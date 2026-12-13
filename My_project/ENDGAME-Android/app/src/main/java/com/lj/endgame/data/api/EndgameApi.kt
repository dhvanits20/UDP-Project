package com.lj.endgame.data.api

import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import com.lj.endgame.data.model.*
import com.lj.endgame.data.prefs.AppPrefs
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class EndgameApi(private val prefs: AppPrefs) {
    private val gson = Gson()
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        .build()

    private inline fun <reified T> parseType(): java.lang.reflect.Type =
        object : TypeToken<T>() {}.type

    private suspend fun <T> request(
        method: String,
        path: String,
        body: Any? = null,
        requireAuth: Boolean = false,
        responseType: java.lang.reflect.Type
    ): Result<T> = withContext(Dispatchers.IO) {
        try {
            val url = "${prefs.getApiBaseUrl()}$path"
            val builder = Request.Builder().url(url)

            val token = prefs.getToken()
            if (!token.isNullOrBlank()) {
                builder.addHeader("Authorization", "Bearer $token")
            } else if (requireAuth) {
                return@withContext Result.failure(IllegalStateException("Please log in first."))
            }

            val reqBody = body?.let { gson.toJson(it).toRequestBody(jsonMediaType) }
                ?: if (method == "POST" || method == "PUT" || method == "PATCH") {
                    "{}".toRequestBody(jsonMediaType)
                } else null

            when (method) {
                "GET" -> builder.get()
                "POST" -> builder.post(reqBody!!)
                "PUT" -> builder.put(reqBody!!)
                "PATCH" -> builder.patch(reqBody!!)
                "DELETE" -> if (reqBody != null) builder.delete(reqBody) else builder.delete()
            }

            httpClient.newCall(builder.build()).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                if (!res.isSuccessful) {
                    val errMsg = runCatching {
                        gson.fromJson(raw, ApiErrorResponse::class.java)?.message
                    }.getOrNull()?.takeIf { it.isNotBlank() }
                        ?: "Server returned HTTP ${res.code}"
                    return@withContext Result.failure(Exception(errMsg))
                }
                val parsed: T = gson.fromJson(raw, responseType)
                Result.success(parsed)
            }
        } catch (e: Exception) {
            val friendly = when {
                e.message?.contains("Failed to connect", ignoreCase = true) == true ||
                    e.message?.contains("ECONNREFUSED", ignoreCase = true) == true ||
                    e.message?.contains("timeout", ignoreCase = true) == true ->
                    "Cannot reach ENDGAME server at ${prefs.getApiBaseUrl()}. Check Server Settings (10.0.2.2 for Emulator or PC LAN IP for Wi-Fi)."
                else -> e.message ?: "Network error"
            }
            Result.failure(Exception(friendly))
        }
    }

    suspend fun checkHealth(): Result<String> = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${prefs.getApiBaseUrl()}/").get().build()
            httpClient.newCall(req).execute().use { res ->
                if (res.isSuccessful) Result.success(res.body?.string() ?: "Connected")
                else Result.failure(Exception("HTTP ${res.code}"))
            }
        } catch (e: Exception) {
            Result.failure(Exception(e.message ?: "Connection failed"))
        }
    }

    // Auth
    suspend fun login(email: String, password: String): Result<UserProfile> =
        request("POST", "/api/auth/login", mapOf("email" to email, "password" to password), false, UserProfile::class.java)

    suspend fun register(
        name: String,
        email: String,
        password: String,
        role: String,
        studioName: String? = null
    ): Result<UserProfile> {
        val payload = mutableMapOf<String, Any>("name" to name, "email" to email, "password" to password, "role" to role)
        if (!studioName.isNullOrBlank()) payload["studio_name"] = studioName
        return request("POST", "/api/auth/register", payload, false, UserProfile::class.java)
    }

    suspend fun forgotPassword(email: String): Result<GenericMessageResponse> =
        request("POST", "/api/auth/forgot-password", mapOf("email" to email), false, GenericMessageResponse::class.java)

    // Games, Categories, News, Reviews
    suspend fun getGames(search: String = "", categoryId: String = ""): Result<List<GameItem>> {
        val params = mutableListOf<String>()
        if (search.isNotBlank()) params.add("search=${URLEncoder.encode(search.trim(), "UTF-8")}")
        if (categoryId.isNotBlank()) params.add("category=${URLEncoder.encode(categoryId, "UTF-8")}")
        val query = if (params.isEmpty()) "" else "?${params.joinToString("&")}"
        return request("GET", "/api/games$query", null, false, parseType<List<GameItem>>())
    }

    suspend fun getCategories(): Result<List<CategoryItem>> =
        request("GET", "/api/games/categories", null, false, parseType<List<CategoryItem>>())

    suspend fun getNews(): Result<List<NewsItem>> =
        request("GET", "/api/games/news", null, false, parseType<List<NewsItem>>())

    suspend fun getGameReviews(gameId: String): Result<List<ReviewItem>> =
        request("GET", "/api/games/$gameId/reviews", null, false, parseType<List<ReviewItem>>())

    suspend fun getAllReviews(): Result<List<ReviewItem>> =
        request("GET", "/api/games/reviews/all", null, false, parseType<List<ReviewItem>>())

    suspend fun createReview(gameId: String, rating: Int, comment: String): Result<GenericMessageResponse> =
        request("POST", "/api/games/$gameId/reviews", mapOf("rating" to rating, "comment" to comment), true, GenericMessageResponse::class.java)

    // Scores & Leaderboard
    suspend fun getTopScores(gameId: String? = null, limit: Int = 25): Result<List<ScoreItem>> {
        val q = buildString {
            append("?limit=$limit")
            if (!gameId.isNullOrBlank()) append("&game_id=$gameId")
        }
        return request("GET", "/api/scores/top$q", null, false, parseType<List<ScoreItem>>())
    }

    suspend fun submitScore(gameId: String, score: Int): Result<SubmitScoreResponse> =
        request("POST", "/api/scores", mapOf("game_id" to gameId, "score" to score), true, SubmitScoreResponse::class.java)

    // AI Chatbot
    suspend fun sendChatMessage(message: String): Result<ChatResponse> =
        request("POST", "/api/chat", mapOf("message" to message), false, ChatResponse::class.java)

    // Player Dashboard, Profile & Rewards
    suspend fun getUserDashboard(): Result<UserDashboardResponse> =
        request("GET", "/api/users/dashboard", null, true, UserDashboardResponse::class.java)

    suspend fun updateProfile(name: String? = null, avatar: String? = null): Result<UserProfile> {
        val payload = mutableMapOf<String, Any>()
        if (!name.isNullOrBlank()) payload["name"] = name
        if (avatar != null) payload["avatar"] = avatar
        return request("PUT", "/api/users/profile", payload, true, UserProfile::class.java)
    }

    suspend fun redeemReward(rewardId: String): Result<RedeemRewardResponse> =
        request("POST", "/api/users/rewards/$rewardId/redeem", emptyMap<String, Any>(), true, RedeemRewardResponse::class.java)

    // Developer Portal
    suspend fun getDeveloperDashboard(): Result<DeveloperDashboardResponse> =
        request("GET", "/api/developer/dashboard", null, true, DeveloperDashboardResponse::class.java)

    suspend fun markNotificationRead(id: String): Result<GenericMessageResponse> =
        request("PATCH", "/api/developer/notifications/$id/read", emptyMap<String, Any>(), true, GenericMessageResponse::class.java)

    // Admin Moderation
    suspend fun getAdminDashboard(): Result<AdminDashboardResponse> =
        request("GET", "/api/admin/dashboard", null, true, AdminDashboardResponse::class.java)

    suspend fun getAdminSubmissions(): Result<List<GameSubmissionItem>> =
        request("GET", "/api/admin/submissions", null, true, parseType<List<GameSubmissionItem>>())

    suspend fun prepareSubmissionPreview(id: String): Result<GameSubmissionItem> =
        request("POST", "/api/admin/submissions/$id/prepare", emptyMap<String, Any>(), true, GameSubmissionItem::class.java)

    suspend fun approveSubmission(id: String): Result<GenericMessageResponse> =
        request("POST", "/api/admin/submissions/$id/approve", emptyMap<String, Any>(), true, GenericMessageResponse::class.java)

    suspend fun rejectSubmission(id: String, reason: String): Result<GenericMessageResponse> =
        request("POST", "/api/admin/submissions/$id/reject", mapOf("feedback" to reason), true, GenericMessageResponse::class.java)
}
