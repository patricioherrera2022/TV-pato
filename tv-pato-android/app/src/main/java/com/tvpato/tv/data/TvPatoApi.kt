package com.tvpato.tv.data

import com.tvpato.tv.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class TvPatoApi {
    private val baseUrl = BuildConfig.API_BASE_URL.trimEnd('/')
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    fun buildProxyUrl(streamUrl: String, headers: StreamHeaders? = null): String {
        val encodedUrl = URLEncoder.encode(streamUrl, "UTF-8")
        val sb = StringBuilder("$baseUrl/api/proxy?url=$encodedUrl")
        headers?.referer?.takeIf { it.isNotBlank() }?.let {
            sb.append("&ref=").append(URLEncoder.encode(it, "UTF-8"))
        }
        headers?.userAgent?.takeIf { it.isNotBlank() }?.let {
            sb.append("&ua=").append(URLEncoder.encode(it, "UTF-8"))
        }
        return sb.toString()
    }

    suspend fun login(username: String, password: String): Result<AuthUser> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = JSONObject()
                .put("username", username.trim())
                .put("password", password)
                .toString()
            val req = Request.Builder()
                .url("$baseUrl/api/auth/login")
                .post(payload.toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                val json = if (body.isNotBlank()) JSONObject(body) else JSONObject()
                if (!res.isSuccessful) {
                    throw IllegalStateException(json.optString("error", "Usuario o contraseña incorrectos"))
                }
                val u = json.getJSONObject("user")
                AuthUser(
                    id = u.optString("id"),
                    username = u.optString("username"),
                    displayName = u.optString("displayName", u.optString("username")),
                )
            }
        }
    }

    suspend fun register(username: String, password: String, displayName: String): Result<AuthUser> =
        withContext(Dispatchers.IO) {
            runCatching {
                val payload = JSONObject()
                    .put("username", username.trim())
                    .put("password", password)
                    .put("displayName", displayName.trim().ifBlank { username.trim() })
                    .toString()
                val req = Request.Builder()
                    .url("$baseUrl/api/auth/register")
                    .post(payload.toRequestBody(jsonMediaType))
                    .build()
                client.newCall(req).execute().use { res ->
                    val body = res.body?.string().orEmpty()
                    val json = if (body.isNotBlank()) JSONObject(body) else JSONObject()
                    if (!res.isSuccessful) {
                        throw IllegalStateException(json.optString("error", "No se pudo crear la cuenta"))
                    }
                    val u = json.getJSONObject("user")
                    AuthUser(
                        id = u.optString("id"),
                        username = u.optString("username"),
                        displayName = u.optString("displayName", u.optString("username")),
                    )
                }
            }
        }

    suspend fun fetchCatalog(region: RegionTab): Result<CatalogResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder()
                .url("$baseUrl/api/catalog?region=${region.key}")
                .get()
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    throw IllegalStateException("Error del servidor (${res.code})")
                }
                val json = JSONObject(res.body?.string().orEmpty())
                val channelsArr = json.optJSONArray("channels") ?: JSONArray()
                val channels = ArrayList<Channel>(channelsArr.length())
                for (i in 0 until channelsArr.length()) {
                    val obj = channelsArr.getJSONObject(i)
                    val backupsArr = obj.optJSONArray("backupUrls")
                    val backups = mutableListOf<String>()
                    if (backupsArr != null) {
                        for (j in 0 until backupsArr.length()) {
                            backupsArr.optString(j).takeIf { it.isNotBlank() }?.let { backups.add(it) }
                        }
                    }
                    val headersObj = obj.optJSONObject("headers")
                    val headers = headersObj?.let {
                        StreamHeaders(
                            referer = it.optString("referer").ifBlank { null },
                            userAgent = it.optString("userAgent").ifBlank { null },
                        )
                    }
                    val ch = Channel(
                        id = obj.optString("id"),
                        name = obj.optString("name", "Canal"),
                        url = obj.optString("url"),
                        backupUrls = backups,
                        logo = obj.optString("logo").ifBlank { null },
                        group = obj.optString("group", "General").ifBlank { "General" },
                        country = obj.optString("country").ifBlank { null },
                        tvgId = obj.optString("tvgId").ifBlank { null },
                        youtubeId = obj.optString("youtubeId").ifBlank { null },
                        youtubeChannelId = obj.optString("youtubeChannelId").ifBlank { null },
                        isRadio = obj.optBoolean("isRadio", false),
                        verified = obj.optBoolean("verified", false),
                        headers = headers,
                    )
                    // ExoPlayer plays direct HLS/HTTP/Radio streams natively; skip iframe-only YouTube embeds
                    if (!ch.isYouTube && ch.url.isNotBlank()) {
                        channels.add(ch)
                    }
                }

                val counts = linkedMapOf<String, Int>()
                for (ch in channels) {
                    counts[ch.group] = (counts[ch.group] ?: 0) + 1
                }
                val categories = counts.entries
                    .sortedByDescending { it.value }
                    .map { CategorySummary(it.key, it.value) }

                CatalogResponse(
                    source = json.optString("source", "Catálogo TV Pato"),
                    channels = channels,
                    categories = categories,
                )
            }
        }
    }

    suspend fun fetchEpg(): Map<String, ChannelEpg> = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder()
                .url("$baseUrl/api/epg")
                .get()
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@runCatching emptyMap()
                val json = JSONObject(res.body?.string().orEmpty())
                val epgObj = json.optJSONObject("epg") ?: return@runCatching emptyMap()
                val map = HashMap<String, ChannelEpg>()
                val keys = epgObj.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    val item = epgObj.optJSONObject(key) ?: continue
                    val cur = item.optJSONObject("current")?.let {
                        EpgProgram(
                            title = it.optString("title"),
                            start = it.optLong("start"),
                            stop = it.optLong("stop"),
                        )
                    }
                    val nxt = item.optJSONObject("next")?.let {
                        EpgProgram(
                            title = it.optString("title"),
                            start = it.optLong("start"),
                            stop = it.optLong("stop"),
                        )
                    }
                    if (cur != null || nxt != null) {
                        map[key.lowercase()] = ChannelEpg(cur, nxt)
                    }
                }
                map
            }
        }.getOrDefault(emptyMap())
    }

    suspend fun fetchAppVersion(): AppUpdateInfo? = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder()
                .url("$baseUrl/api/app-version")
                .get()
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@runCatching null
                val json = JSONObject(res.body?.string().orEmpty())
                val code = json.optInt("versionCode", 0)
                val apkUrl = json.optString("apkUrl", "")
                if (code <= 0 || apkUrl.isBlank()) return@runCatching null
                AppUpdateInfo(
                    versionCode = code,
                    versionName = json.optString("versionName", "$code"),
                    apkUrl = apkUrl,
                    changelog = json.optString("changelog", "Hay una nueva versión de TV Pato disponible."),
                    forceUpdate = json.optBoolean("forceUpdate", false),
                )
            }
        }.getOrNull()
    }
}
