using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

const string folder = "GameHubAgent";
var dataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), folder);
Directory.CreateDirectory(dataDir);
var configPath = Path.Combine(dataDir, "device.json");
var config = File.Exists(configPath)
    ? JsonSerializer.Deserialize<AgentConfig>(await File.ReadAllTextAsync(configPath)) ?? new AgentConfig()
    : new AgentConfig();

if (string.IsNullOrWhiteSpace(config.ProjectUrl))
{
    Console.Write("Supabase project URL: ");
    config.ProjectUrl = Console.ReadLine()?.Trim() ?? "";
}
if (string.IsNullOrWhiteSpace(config.PublishableKey))
{
    Console.Write("Supabase publishable/anon key (public key only): ");
    config.PublishableKey = Console.ReadLine()?.Trim() ?? "";
}
if (!Uri.TryCreate(config.ProjectUrl, UriKind.Absolute, out _ ) || string.IsNullOrWhiteSpace(config.PublishableKey))
{
    Console.WriteLine("Configuration is incomplete. Close and restart the agent.");
    return;
}

using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(12) };
var endpoint = config.ProjectUrl.TrimEnd('/') + "/functions/v1/device-agent";
http.DefaultRequestHeaders.Add("apikey", config.PublishableKey);

if (string.IsNullOrWhiteSpace(config.AgentToken))
{
    Console.Write("One-time pairing code from GameHub (valid for 5 minutes): ");
    var pairingCode = Console.ReadLine()?.Trim().ToUpperInvariant() ?? "";
    if (pairingCode.Length != 12)
    {
        Console.WriteLine("Pairing code must contain 12 characters.");
        return;
    }

    config.AgentToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
        .TrimEnd('=').Replace('+', '-').Replace('/', '_');
    var pair = await Post(endpoint, new { action = "pair", pairing_code = pairingCode, agent_token = config.AgentToken }, null);
    if (!pair.Success)
    {
        config.AgentToken = null;
        Console.WriteLine("Pairing failed: " + pair.Error);
        return;
    }
    config.DeviceId = pair.Data?.GetProperty("device").GetProperty("id").GetString();
    config.StationId = pair.Data?.GetProperty("device").GetProperty("station_id").GetString();
    await SaveConfig();
    Console.WriteLine("PC paired successfully. Keep this Windows account signed in for automatic session enforcement.");
}

Console.WriteLine("GameHub Agent is running. Press Ctrl+C to stop.");
Console.WriteLine("This agent must run in the interactive Windows customer account, not as a Windows service.");
var warnedFive = false;
var warnedOne = false;
var lockedForSession = false;
DateTimeOffset? cachedExpiry = config.CachedExpiryUtc;

while (true)
{
    try
    {
        var response = await Post(endpoint, new { action = "heartbeat" }, config.AgentToken);
        if (response.Success && response.Data is not null)
        {
            var root = response.Data.Value;
            var session = root.TryGetProperty("session", out var s) && s.ValueKind == JsonValueKind.Object ? s : (JsonElement?)null;
            if (session.HasValue && session.Value.TryGetProperty("expires_at", out var exp) && exp.ValueKind == JsonValueKind.String)
            {
                cachedExpiry = DateTimeOffset.Parse(exp.GetString()!).ToUniversalTime();
                config.CachedExpiryUtc = cachedExpiry;
                await SaveConfig();
                lockedForSession = false;
            }
            else if (session.HasValue && session.Value.TryGetProperty("session_status", out var status) && status.GetString() == "paused")
            {
                cachedExpiry = null;
                config.CachedExpiryUtc = null;
                await SaveConfig();
            }
            else if (!session.HasValue)
            {
                cachedExpiry = null;
                config.CachedExpiryUtc = null;
                await SaveConfig();
                warnedFive = false;
                warnedOne = false;
                lockedForSession = false;
            }

            if (root.TryGetProperty("commands", out var commands) && commands.ValueKind == JsonValueKind.Array)
            {
                foreach (var command in commands.EnumerateArray())
                {
                    var id = command.GetProperty("id").GetString() ?? "";
                    var type = command.GetProperty("command_type").GetString() ?? "";
                    var ok = false;
                    if (type == "lock_session")
                    {
                        ok = LockWorkStation();
                        lockedForSession = ok;
                    }
                    else if (type == "show_expiry_warning")
                    {
                        Console.WriteLine("A manager has sent a session warning.");
                        ok = true;
                    }
                    var ack = await Post(endpoint, new { action = "acknowledge", command_id = id, status = ok ? "completed" : "failed", result = new { message = ok ? "Command handled by Windows agent." : "Unsupported command or Windows lock request failed." } }, config.AgentToken);
                    if (!ack.Success) Console.WriteLine("Could not acknowledge command " + id + ": " + ack.Error);
                }
            }
        }
        else if (!response.Success)
        {
            Console.WriteLine("GameHub connection issue: " + response.Error);
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine("Network unavailable; checking the last cached session deadline locally. " + ex.Message);
    }

    if (cachedExpiry.HasValue && !lockedForSession)
    {
        var remaining = cachedExpiry.Value - DateTimeOffset.UtcNow;
        if (remaining <= TimeSpan.Zero)
        {
            Console.WriteLine("Session expired. Locking this Windows workstation.");
            lockedForSession = LockWorkStation();
        }
        else if (remaining <= TimeSpan.FromMinutes(1) && !warnedOne)
        {
            Console.WriteLine("WARNING: 1 minute remaining.");
            warnedOne = true;
        }
        else if (remaining <= TimeSpan.FromMinutes(5) && !warnedFive)
        {
            Console.WriteLine("WARNING: 5 minutes remaining.");
            warnedFive = true;
        }
    }

    await Task.Delay(TimeSpan.FromSeconds(5));
}

async Task SaveConfig() => await File.WriteAllTextAsync(configPath, JsonSerializer.Serialize(config, new JsonSerializerOptions { WriteIndented = true }));

async Task<ApiResult> Post(string url, object body, string? bearer)
{
    using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
    if (!string.IsNullOrWhiteSpace(bearer)) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);
    using var response = await http.SendAsync(request);
    var text = await response.Content.ReadAsStringAsync();
    using var parsed = JsonDocument.Parse(string.IsNullOrWhiteSpace(text) ? "{}" : text);
    var root = parsed.RootElement.Clone();
    var error = root.TryGetProperty("error", out var e) ? e.GetString() : null;
    return new ApiResult(response.IsSuccessStatusCode, root, error);
}

static bool LockWorkStation()
{
    try { return NativeMethods.LockWorkStation(); }
    catch { return false; }
}

sealed class AgentConfig
{
    public string ProjectUrl { get; set; } = "";
    public string PublishableKey { get; set; } = "";
    public string? AgentToken { get; set; }
    public string? DeviceId { get; set; }
    public string? StationId { get; set; }
    public DateTimeOffset? CachedExpiryUtc { get; set; }
}

sealed record ApiResult(bool Success, JsonElement? Data, string? Error);

static class NativeMethods
{
    [DllImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool LockWorkStation();
}
