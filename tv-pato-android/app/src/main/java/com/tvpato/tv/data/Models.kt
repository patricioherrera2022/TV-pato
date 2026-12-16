package com.tvpato.tv.data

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
