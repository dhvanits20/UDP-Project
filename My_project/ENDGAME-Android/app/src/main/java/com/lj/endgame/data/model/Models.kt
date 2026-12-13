package com.lj.endgame.data.model

import com.google.gson.annotations.SerializedName

data class ApiErrorResponse(
    val message: String? = null
)

data class CategoryItem(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val slug: String = ""
)

data class DeveloperRef(
    @SerializedName("_id") val id: String = "",
    val name: String? = null,
    val studio_name: String? = null
)

data class GameItem(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val category_id: CategoryItem? = null,
    val description: String? = null,
    val image_url: String? = null,
    val video_url: String? = null,
    val game_type: String? = null,
    val game_entry_point: String? = null,
    val developer_id: DeveloperRef? = null,
    val status: String? = "public",
    val plays_count: Int? = null,
    val reviews_count: Int? = null,
    val createdAt: String? = null
)

data class UserProfile(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val role: String = "player",
    val avatar: String = "",
    val coins: Int = 0,
    val active_avatar_border: Boolean = false,
    val vip_badge: Boolean = false,
    val booster_expires_at: String? = null,
    val studio_name: String? = null,
    val token: String? = null
)

data class UserRef(
    @SerializedName("_id") val id: String = "",
    val name: String = "Player",
    val role: String? = null,
    val avatar: String? = null,
    val vip_badge: Boolean = false,
    val active_avatar_border: Boolean = false
)

data class GameTitleRef(
    @SerializedName("_id") val id: String = "",
    val title: String = "Game",
    val image_url: String? = null
)

data class ScoreItem(
    @SerializedName("_id") val id: String = "",
    val user_id: UserRef? = null,
    val game_id: GameTitleRef? = null,
    val score: Int = 0,
    val createdAt: String? = null
)

data class ReviewItem(
    @SerializedName("_id") val id: String = "",
    val user_id: UserRef? = null,
    val game_id: GameTitleRef? = null,
    val rating: Int = 5,
    val comment: String? = null,
    val createdAt: String? = null
)

data class AchievementItem(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val description: String = "",
    val icon: String = "🏆",
    val criteria_type: String = "",
    val criteria_value: Int = 1
)

data class UserAchievementItem(
    @SerializedName("_id") val id: String = "",
    val achievement_id: String = "",
    val earned_at: String? = null
)

data class RewardItem(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val description: String = "",
    val icon: String = "🎁",
    val cost: Int = 0,
    val reward_type: String = "other",
    val is_active: Boolean = true
)

data class UserDashboardResponse(
    val user: UserProfile? = null,
    val scores: List<ScoreItem> = emptyList(),
    val reviews: List<ReviewItem> = emptyList(),
    val achievements: List<AchievementItem> = emptyList(),
    val userAchievements: List<UserAchievementItem> = emptyList(),
    val rewards: List<RewardItem> = emptyList()
)

data class RedeemRewardResponse(
    val message: String? = null,
    val user: UserProfile? = null
)

data class SubmitScoreResponse(
    val success: Boolean = false,
    val coinsEarned: Int = 0,
    val boosterApplied: Boolean = false,
    val totalCoins: Int = 0,
    val message: String? = null
)

data class NewsItem(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val category: String = "Platform Updates",
    val summary: String = "",
    val content: String = "",
    val image_url: String? = null,
    val author_name: String = "ENDGAME Team",
    val createdAt: String? = null
)

data class ChatGameCard(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val description: String? = null,
    val image_url: String? = null,
    val category: String? = null
)

data class ChatResponse(
    val reply: String = "",
    val mood: String? = null,
    val games: List<ChatGameCard> = emptyList()
)

data class NotificationItem(
    @SerializedName("_id") val id: String = "",
    val type: String = "info",
    val title: String = "",
    val message: String = "",
    val game_title: String? = null,
    val read: Boolean = false,
    val createdAt: String? = null
)

data class GameSubmissionItem(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val description: String = "",
    val image_url: String? = null,
    val game_type: String? = null,
    val game_entry_point: String? = null,
    val developer_name: String = "",
    val developer_email: String = "",
    val status: String = "pending",
    val admin_feedback: String? = null,
    val category_id: CategoryItem? = null,
    val createdAt: String? = null
)

data class DeveloperDashboardResponse(
    val user: UserProfile? = null,
    val totalGames: Int = 0,
    val totalPlays: Int = 0,
    val totalReviews: Int = 0,
    val pendingSubmissions: Int = 0,
    val myGames: List<GameItem> = emptyList(),
    val mySubmissions: List<GameSubmissionItem> = emptyList(),
    val notifications: List<NotificationItem> = emptyList(),
    val unreadNotificationsCount: Int = 0
)

data class AdminDashboardResponse(
    val totalGames: Int = 0,
    val totalPlayers: Int = 0,
    val totalDevelopers: Int = 0,
    val pendingSubmissions: Int = 0,
    val totalRevenue: Int = 0
)

data class GenericMessageResponse(
    val message: String? = null,
    val coinsAwarded: Int? = null
)
