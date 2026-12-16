package com.tvpato.tv.data

enum class DeviceProfile(val key: String, val title: String, val subtitle: String) {
    FIRE_TV("fire_tv", "Fire TV Stick / Smart TV", "Control remoto, Guía 3 columnas y Filas TV"),
    MOBILE("mobile", "Celular Android", "Táctil con barra inferior y pantalla completa horizontal"),
    TABLET("tablet", "Tablet", "Vista dividida panorámica con lista lateral"),
}

enum class TvLayoutStyle(val key: String, val label: String) {
    GUIDE_3COL("guide", "Guía 3 Col"),
    ROWS_CAROUSEL("rows", "Filas TV"),
}

enum class RegionTab(val key: String, val label: String) {
    FEATURED("featured", "Destacados"),
    AR("ar", "Argentina"),
    LATAM("latam", "Latam"),
    WORLD("world", "Mundo"),
    FREETV("freetv", "Free-TV"),
}

data class StreamHeaders(
    val referer: String? = null,
    val userAgent: String? = null,
)

data class Channel(
    val id: String,
    val name: String,
    val url: String,
    val backupUrls: List<String> = emptyList(),
    val logo: String? = null,
    val group: String = "General",
    val country: String? = null,
    val tvgId: String? = null,
    val youtubeId: String? = null,
    val youtubeChannelId: String? = null,
    val isRadio: Boolean = false,
    val verified: Boolean = false,
    val headers: StreamHeaders? = null,
) {
    val isYouTube: Boolean
        get() = !youtubeId.isNullOrBlank() || !youtubeChannelId.isNullOrBlank()
}

data class CategorySummary(
    val name: String,
    val count: Int,
)

data class CatalogResponse(
    val source: String,
    val channels: List<Channel>,
    val categories: List<CategorySummary>,
)

data class EpgProgram(
    val title: String,
    val start: Long,
    val stop: Long,
)

data class ChannelEpg(
    val current: EpgProgram? = null,
    val next: EpgProgram? = null,
)

data class AuthUser(
    val id: String,
    val username: String,
    val displayName: String,
)

data class AppUpdateInfo(
    val versionCode: Int,
    val versionName: String,
    val apkUrl: String,
    val changelog: String,
    val forceUpdate: Boolean = false,
)

enum class AppSection {
    LIVE,
    MOVIES,
}

data class MovieGenre(val id: Int?, val name: String)

val MOVIE_GENRES = listOf(
    MovieGenre(null, "Tendencias"),
    MovieGenre(28, "Acción"),
    MovieGenre(12, "Aventura"),
    MovieGenre(16, "Animación"),
    MovieGenre(35, "Comedia"),
    MovieGenre(80, "Crimen"),
    MovieGenre(99, "Documental"),
    MovieGenre(18, "Drama"),
    MovieGenre(10751, "Familia"),
    MovieGenre(14, "Fantasía"),
    MovieGenre(27, "Terror"),
    MovieGenre(10749, "Romance"),
    MovieGenre(878, "Ciencia Ficción"),
    MovieGenre(53, "Suspenso"),
)

data class WatchProviderInfo(
    val name: String,
    val logoUrl: String?,
    val link: String?,
)

data class MovieItem(
    val id: String,
    val tmdbId: Int? = null,
    val title: String,
    val year: String = "",
    val overview: String = "",
    val posterUrl: String? = null,
    val backdropUrl: String? = null,
    val rating: Double? = null,
    val runtimeMinutes: Int? = null,
    val genres: List<String> = emptyList(),
    val cast: List<String> = emptyList(),
    val trailerKey: String? = null,
    val streamUrl: String? = null,
    val watchProviders: List<WatchProviderInfo> = emptyList(),
)
