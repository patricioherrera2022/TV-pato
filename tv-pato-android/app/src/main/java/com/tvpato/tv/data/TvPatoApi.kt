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

    suspend fun fetchMovies(
        genreId: Int? = null,
        query: String = "",
        page: Int = 1,
    ): Result<List<MovieItem>> = withContext(Dispatchers.IO) {
        runCatching {
            val url = when {
                query.isNotBlank() ->
                    "$baseUrl/api/tmdb?path=search/movie&query=${URLEncoder.encode(query.trim(), "UTF-8")}&page=$page"
                genreId != null ->
                    "$baseUrl/api/tmdb?path=discover/movie&with_genres=$genreId&page=$page"
                else ->
                    "$baseUrl/api/tmdb?path=trending/movie/week&page=$page"
            }
            val req = Request.Builder().url(url).get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    throw IllegalStateException("Catálogo TMDB no disponible (HTTP ${res.code})")
                }
                val json = JSONObject(res.body?.string().orEmpty())
                val arr = json.optJSONArray("results") ?: JSONArray()
                val list = ArrayList<MovieItem>(arr.length())
                for (i in 0 until arr.length()) {
                    val obj = arr.getJSONObject(i)
                    val tmdbId = obj.optInt("id", 0)
                    if (tmdbId <= 0) continue
                    val posterPath = obj.optString("poster_path").takeIf { it.isNotBlank() && it != "null" }
                    val backdropPath = obj.optString("backdrop_path").takeIf { it.isNotBlank() && it != "null" }
                    val release = obj.optString("release_date", "")
                    val vote = obj.optDouble("vote_average", 0.0).takeIf { !it.isNaN() && it > 0 }
                    list.add(
                        MovieItem(
                            id = "tmdb_$tmdbId",
                            tmdbId = tmdbId,
                            title = obj.optString("title").ifBlank { obj.optString("original_title", "Película") },
                            year = release.take(4),
                            overview = obj.optString("overview", ""),
                            posterUrl = posterPath?.let { "https://image.tmdb.org/t/p/w500$it" },
                            backdropUrl = backdropPath?.let { "https://image.tmdb.org/t/p/w1280$it" },
                            rating = vote,
                        ),
                    )
                }
                list
            }
        }
    }

    suspend fun fetchMovieDetail(base: MovieItem): MovieItem = withContext(Dispatchers.IO) {
        val tmdbId = base.tmdbId ?: return@withContext base
        var enriched = base
        runCatching {
            val req = Request.Builder().url("$baseUrl/api/tmdb?path=movie/$tmdbId").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use
                val json = JSONObject(res.body?.string().orEmpty())
                val runtime = json.optInt("runtime", 0).takeIf { it > 0 }
                val genresArr = json.optJSONArray("genres") ?: JSONArray()
                val genres = (0 until genresArr.length()).mapNotNull {
                    genresArr.optJSONObject(it)?.optString("name")?.takeIf { n -> n.isNotBlank() }
                }
                val castArr = json.optJSONObject("credits")?.optJSONArray("cast") ?: JSONArray()
                val cast = (0 until minOf(castArr.length(), 8)).mapNotNull {
                    castArr.optJSONObject(it)?.optString("name")?.takeIf { n -> n.isNotBlank() }
                }
                val videosArr = json.optJSONObject("videos")?.optJSONArray("results") ?: JSONArray()
                var trailerKey: String? = null
                for (i in 0 until videosArr.length()) {
                    val v = videosArr.optJSONObject(i) ?: continue
                    if (v.optString("site").equals("YouTube", ignoreCase = true)) {
                        val key = v.optString("key")
                        if (key.isNotBlank()) {
                            if (v.optString("type").equals("Trailer", ignoreCase = true)) {
                                trailerKey = key
                                break
                            }
                            if (trailerKey == null) trailerKey = key
                        }
                    }
                }
                enriched = enriched.copy(
                    overview = json.optString("overview").ifBlank { enriched.overview },
                    runtimeMinutes = runtime,
                    genres = genres,
                    cast = cast,
                    trailerKey = trailerKey,
                )
            }
        }
        runCatching {
            val req = Request.Builder().url("$baseUrl/api/tmdb?path=movie/$tmdbId/watch/providers").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use
                val json = JSONObject(res.body?.string().orEmpty())
                val ar = json.optJSONObject("results")?.optJSONObject("AR") ?: return@use
                val link = ar.optString("link").ifBlank { null }
                val providers = mutableListOf<WatchProviderInfo>()
                val seen = hashSetOf<String>()
                for (bucket in listOf("flatrate", "free", "ads", "rent")) {
                    val arr = ar.optJSONArray(bucket) ?: continue
                    for (i in 0 until arr.length()) {
                        val p = arr.optJSONObject(i) ?: continue
                        val name = p.optString("provider_name")
                        if (name.isNotBlank() && seen.add(name)) {
                            val logo = p.optString("logo_path").takeIf { it.isNotBlank() && it != "null" }
                            providers.add(
                                WatchProviderInfo(
                                    name = name,
                                    logoUrl = logo?.let { "https://image.tmdb.org/t/p/w92$it" },
                                    link = link,
                                ),
                            )
                        }
                    }
                }
                enriched = enriched.copy(watchProviders = providers)
            }
        }
        enriched
    }
}
