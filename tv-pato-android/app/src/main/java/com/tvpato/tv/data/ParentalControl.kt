package com.tvpato.tv.data

object ParentalControl {
    const val PIN = "5229"

    private val adultRegex = Regex(
        """\b(adult|adulto|adultos|xxx|\+18|18\+|porn|porno|erotic|erotico|erótico|playboy|venus|sex|sexual|hot\s?tv|hentai|brazzers|hustler|penthouse|dorcel|redlight|vivid)\b""",
        RegexOption.IGNORE_CASE,
    )

    fun isAdultCategory(category: String): Boolean = adultRegex.containsMatchIn(category)

    fun isAdultChannel(channel: Channel): Boolean =
        adultRegex.containsMatchIn(channel.group) || adultRegex.containsMatchIn(channel.name)
}
