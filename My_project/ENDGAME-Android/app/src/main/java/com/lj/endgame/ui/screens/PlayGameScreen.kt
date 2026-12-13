package com.lj.endgame.ui.screens

import android.annotation.SuppressLint
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.google.gson.Gson
import com.lj.endgame.data.api.EndgameApi
import com.lj.endgame.data.model.GameItem
import com.lj.endgame.data.model.ReviewItem
import com.lj.endgame.data.model.UserProfile
import com.lj.endgame.data.prefs.AppPrefs
import com.lj.endgame.ui.components.NetworkImage
import com.lj.endgame.ui.components.RuntimeChip
import com.lj.endgame.ui.theme.EndgameColors
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun PlayGameScreen(
    game: GameItem,
    api: EndgameApi,
    prefs: AppPrefs,
    currentUser: UserProfile?,
    overridePlayUrl: String? = null,
    onBack: () -> Unit,
    onRequireLogin: () -> Unit,
    onUserUpdated: (UserProfile) -> Unit
) {
    val scope = rememberCoroutineScope()
    val gson = remember { Gson() }
    var isPlaying by remember { mutableStateOf(overridePlayUrl != null) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var reviews by remember { mutableStateOf<List<ReviewItem>>(emptyList()) }
    var reviewRating by remember { mutableStateOf(5) }
    var reviewComment by remember { mutableStateOf("") }
    var statusBanner by remember { mutableStateOf<String?>(null) }
    var showGuestBlockedDialog by remember { mutableStateOf(false) }
    var showScoreDialog by remember { mutableStateOf(false) }
    var scoreInput by remember { mutableStateOf("100") }

    val targetUrl = remember(game, overridePlayUrl) {
        overridePlayUrl ?: prefs.resolvePlayUrl(game.id, game.title, game.game_entry_point)
    }

    fun loadReviews() {
        if (game.id.isBlank()) return
        scope.launch {
            api.getGameReviews(game.id).onSuccess { reviews = it }
        }
    }

    LaunchedEffect(game.id) {
        loadReviews()
    }

    fun launchWebGame() {
        if (currentUser == null) {
            if (prefs.getGuestPlays() >= AppPrefs.MAX_GUEST_PLAYS) {
                showGuestBlockedDialog = true
                return
            }
            prefs.incrementGuestPlays()
        }
        isPlaying = true
    }

    if (showGuestBlockedDialog) {
        AlertDialog(
            onDismissRequest = { showGuestBlockedDialog = false },
            containerColor = EndgameColors.SurfaceDark,
            title = { Text("Free Guest Limit Reached", color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    "You've used all ${AppPrefs.MAX_GUEST_PLAYS} free guest game sessions. Sign in or register for free to unlock unlimited plays, Gamer Coins, and achievements!",
                    color = EndgameColors.TextMuted
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showGuestBlockedDialog = false
                        onRequireLogin()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
                ) {
                    Text("Sign In Now")
                }
            },
            dismissButton = {
                TextButton(onClick = { showGuestBlockedDialog = false }) { Text("Later") }
            }
        )
    }

    if (showScoreDialog) {
        AlertDialog(
            onDismissRequest = { showScoreDialog = false },
            containerColor = EndgameColors.SurfaceDark,
            title = { Text("Submit Game Score", color = EndgameColors.TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Save your session score to earn Gamer Coins and climb the Leaderboard.", fontSize = 12.sp, color = EndgameColors.TextMuted)
                    OutlinedTextField(
                        value = scoreInput,
                        onValueChange = { scoreInput = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Score (points)") },
                        singleLine = true
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val pts = scoreInput.toIntOrNull() ?: 0
                        showScoreDialog = false
                        if (pts > 0 && game.id.isNotBlank()) {
                            scope.launch {
                                api.submitScore(game.id, pts)
                                    .onSuccess { res ->
                                        statusBanner = res.message ?: "Score saved! +${res.coinsEarned} coins"
                                        currentUser?.let { u ->
                                            val updated = u.copy(coins = res.totalCoins)
                                            prefs.updateUser(updated)
                                            onUserUpdated(updated)
                                        }
                                    }
                                    .onFailure { statusBanner = it.message }
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
                ) { Text("Submit") }
            },
            dismissButton = {
                TextButton(onClick = { showScoreDialog = false }) { Text("Cancel") }
            }
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EndgameColors.DeepBg)
    ) {
        // Top Bar
        Surface(color = EndgameColors.SurfaceDark) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = {
                    if (isPlaying && overridePlayUrl == null) isPlaying = false else onBack()
                }) {
                    Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = EndgameColors.TextPrimary)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = game.title,
                        color = EndgameColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        maxLines = 1
                    )
                    Text(
                        text = if (isPlaying) targetUrl else (game.category_id?.name ?: "Game Details"),
                        color = EndgameColors.CyanAccent,
                        fontSize = 11.sp,
                        maxLines = 1
                    )
                }
                if (isPlaying) {
                    if (currentUser != null && game.id.isNotBlank()) {
                        IconButton(onClick = { showScoreDialog = true }) {
                            Icon(Icons.Default.EmojiEvents, contentDescription = "Save Score", tint = EndgameColors.GoldCoin)
                        }
                    }
                    IconButton(onClick = { webViewRef?.reload() }) {
                        Icon(Icons.Default.Refresh, contentDescription = "Reload", tint = EndgameColors.TextPrimary)
                    }
                }
            }
        }

        statusBanner?.let { msg ->
            Surface(color = Color(0xFF1F3830), modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(msg, color = EndgameColors.EmeraldOk, fontSize = 12.sp, modifier = Modifier.weight(1f))
                    TextButton(onClick = { statusBanner = null }) { Text("OK", color = EndgameColors.CyanAccent) }
                }
            }
        }

        if (isPlaying) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        layoutParams = ViewGroup.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.databaseEnabled = true
                        settings.allowFileAccess = true
                        settings.loadWithOverviewMode = true
                        settings.useWideViewPort = true
                        settings.builtInZoomControls = true
                        settings.displayZoomControls = false
                        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                        webChromeClient = WebChromeClient()
                        webViewClient = object : WebViewClient() {
                            override fun onPageFinished(view: WebView?, url: String?) {
                                super.onPageFinished(view, url)
                                val tok = prefs.getToken()
                                val usr = currentUser
                                if (!tok.isNullOrBlank() && usr != null) {
                                    val userJson = gson.toJson(usr)
                                        .replace("\\", "\\\\")
                                        .replace("'", "\\'")
                                    val cleanTok = tok.replace("'", "\\'")
                                    view?.evaluateJavascript(
                                        "try{localStorage.setItem('token','$cleanTok');localStorage.setItem('user','$userJson');}catch(e){}",
                                        null
                                    )
                                }
                            }
                        }
                        loadUrl(targetUrl)
                        webViewRef = this
                    }
                }
            )
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item {
                    NetworkImage(
                        url = prefs.resolveAssetUrl(game.image_url),
                        contentDescription = game.title,
                        httpClient = api.httpClient,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(190.dp)
                    )
                }

                item {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        RuntimeChip(gameType = game.game_type)
                        Text(
                            text = game.developer_id?.studio_name ?: game.developer_id?.name ?: "ENDGAME Studio",
                            color = EndgameColors.TextMuted,
                            fontSize = 13.sp
                        )
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = game.description ?: "Launch and play directly inside ENDGAME's mobile game sandbox.",
                        color = EndgameColors.TextPrimary,
                        fontSize = 14.sp
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Button(
                        onClick = { launchWebGame() },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
                    ) {
                        Icon(Icons.Default.PlayArrow, contentDescription = null)
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("LAUNCH IN MOBILE SANDBOX", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    }
                }

                if (currentUser != null) {
                    item {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                            border = BorderStroke(1.dp, EndgameColors.CardBorder)
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Rate & Review (+15 Coins)", color = EndgameColors.GoldCoin, fontWeight = FontWeight.Bold)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    (1..5).forEach { star ->
                                        FilterChip(
                                            selected = reviewRating == star,
                                            onClick = { reviewRating = star },
                                            label = { Text("$star ★") }
                                        )
                                    }
                                }
                                OutlinedTextField(
                                    value = reviewComment,
                                    onValueChange = { reviewComment = it },
                                    label = { Text("Share your review...") },
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Button(
                                    onClick = {
                                        if (reviewComment.isNotBlank()) {
                                            scope.launch {
                                                api.createReview(game.id, reviewRating, reviewComment)
                                                    .onSuccess { res ->
                                                        reviewComment = ""
                                                        statusBanner = res.message ?: "Review submitted!"
                                                        loadReviews()
                                                    }
                                                    .onFailure { statusBanner = it.message }
                                            }
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.NeonMagenta)
                                ) {
                                    Text("Post Review")
                                }
                            }
                        }
                    }
                }

                item {
                    Text(
                        "Player Reviews (${reviews.size})",
                        color = EndgameColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp
                    )
                }

                if (reviews.isEmpty()) {
                    item {
                        Text("No reviews yet. Be the first player to review!", color = EndgameColors.TextMuted, fontSize = 13.sp)
                    }
                } else {
                    items(reviews, key = { it.id }) { rev ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = EndgameColors.SurfaceDark),
                            border = BorderStroke(1.dp, EndgameColors.CardBorder)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(rev.user_id?.name ?: "Player", color = EndgameColors.CyanAccent, fontWeight = FontWeight.Bold)
                                    Text("★".repeat(rev.rating.coerceIn(1, 5)), color = EndgameColors.GoldCoin)
                                }
                                if (!rev.comment.isNullOrBlank()) {
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(rev.comment, color = EndgameColors.TextPrimary, fontSize = 13.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
