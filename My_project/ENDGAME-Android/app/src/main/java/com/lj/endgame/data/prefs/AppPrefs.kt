package com.lj.endgame.data.prefs

import android.content.Context
import android.content.SharedPreferences
import com.google.gson.Gson
import com.lj.endgame.data.model.UserProfile
import java.net.URI

class AppPrefs(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("endgame_prefs", Context.MODE_PRIVATE)
    private val gson = Gson()

    companion object {
        const val LIVE_CLOUD_URL = "https://endgame-web-production.up.railway.app"
        const val EMULATOR_API_URL = "http://10.0.2.2:5000"
        const val EMULATOR_WEB_URL = "http://10.0.2.2:5173"
        const val MAX_GUEST_PLAYS = 5

        private const val KEY_API_BASE = "api_base_url"
        private const val KEY_WEB_BASE = "web_base_url"
        private const val KEY_TOKEN = "jwt_token"
        private const val KEY_USER = "user_json"
        private const val KEY_GUEST_PLAYS = "guest_plays"
    }

    fun getApiBaseUrl(): String =
        prefs.getString(KEY_API_BASE, LIVE_CLOUD_URL)?.trim()?.trimEnd('/')
            ?.ifEmpty { LIVE_CLOUD_URL } ?: LIVE_CLOUD_URL

    fun getWebBaseUrl(): String {
        val saved = prefs.getString(KEY_WEB_BASE, null)?.trim()?.trimEnd('/')
        if (!saved.isNullOrEmpty()) return saved
        return deriveWebUrlFromApi(getApiBaseUrl())
    }

    fun setServerUrls(apiUrl: String, webUrl: String = "") {
        val cleanApi = normalizeUrl(apiUrl, LIVE_CLOUD_URL)
        val cleanWeb = if (webUrl.isBlank()) deriveWebUrlFromApi(cleanApi) else normalizeUrl(webUrl, LIVE_CLOUD_URL)
        prefs.edit()
            .putString(KEY_API_BASE, cleanApi)
            .putString(KEY_WEB_BASE, cleanWeb)
            .apply()
    }

    fun applyLanPreset(hostIp: String) {
        val cleanHost = hostIp.trim().removePrefix("http://").removePrefix("https://").substringBefore(":").substringBefore("/")
        if (cleanHost.isEmpty()) return
        setServerUrls("http://$cleanHost:5000", "http://$cleanHost:5173")
    }

    fun applyEmulatorPreset() {
        setServerUrls(EMULATOR_API_URL, EMULATOR_WEB_URL)
    }

    fun getToken(): String? = prefs.getString(KEY_TOKEN, null)?.takeIf { it.isNotBlank() }

    fun getUser(): UserProfile? {
        val raw = prefs.getString(KEY_USER, null) ?: return null
        return runCatching { gson.fromJson(raw, UserProfile::class.java) }.getOrNull()
    }

    fun saveSession(token: String, user: UserProfile) {
        prefs.edit()
            .putString(KEY_TOKEN, token)
            .putString(KEY_USER, gson.toJson(user))
            .apply()
    }

    fun updateUser(user: UserProfile) {
        prefs.edit().putString(KEY_USER, gson.toJson(user)).apply()
    }

    fun clearSession() {
        prefs.edit()
            .remove(KEY_TOKEN)
            .remove(KEY_USER)
            .apply()
    }

    fun getGuestPlays(): Int = prefs.getInt(KEY_GUEST_PLAYS, 0)

    fun incrementGuestPlays(): Int {
        val next = getGuestPlays() + 1
        prefs.edit().putInt(KEY_GUEST_PLAYS, next).apply()
        return next
    }

    fun resolveAssetUrl(pathOrUrl: String?): String? {
        if (pathOrUrl.isNullOrBlank()) return null
        val trimmed = pathOrUrl.trim()
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed
        if (trimmed.startsWith("/uploads/")) return "${getApiBaseUrl()}$trimmed"
        if (trimmed.startsWith("/")) return "${getWebBaseUrl()}$trimmed"
        return "${getApiBaseUrl()}/$trimmed"
    }

    fun resolvePlayUrl(gameId: String, title: String, entryPoint: String?, fallbackUrl: String? = null): String {
        val cleanTitle = title.trim().lowercase()
        return when {
            cleanTitle == "chess" -> "${getWebBaseUrl()}/chess"
            cleanTitle == "tic tac toe" -> "${getWebBaseUrl()}/tictactoe"
            !entryPoint.isNullOrBlank() -> resolveAssetUrl(entryPoint) ?: "${getWebBaseUrl()}/play/$gameId"
            !fallbackUrl.isNullOrBlank() -> resolveAssetUrl(fallbackUrl) ?: "${getWebBaseUrl()}/play/$gameId"
            else -> "${getWebBaseUrl()}/play/$gameId"
        }
    }

    private fun normalizeUrl(raw: String, fallback: String): String {
        val trimmed = raw.trim().trimEnd('/')
        if (trimmed.isEmpty()) return fallback
        return if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) trimmed else "http://$trimmed"
    }

    private fun deriveWebUrlFromApi(apiUrl: String): String {
        return runCatching {
            val uri = URI(apiUrl)
            val scheme = uri.scheme ?: "http"
            val host = uri.host ?: return LIVE_CLOUD_URL
            if (scheme == "https" || uri.port == -1) "$scheme://$host" else "$scheme://$host:5173"
        }.getOrDefault(LIVE_CLOUD_URL)
    }
}
