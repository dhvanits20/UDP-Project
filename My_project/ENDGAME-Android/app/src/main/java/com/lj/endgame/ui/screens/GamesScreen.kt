package com.lj.endgame.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.lj.endgame.data.api.EndgameApi
import com.lj.endgame.data.model.CategoryItem
import com.lj.endgame.data.model.GameItem
import com.lj.endgame.data.model.NewsItem
import com.lj.endgame.data.model.UserProfile
import com.lj.endgame.data.prefs.AppPrefs
import com.lj.endgame.ui.components.GameCard
import com.lj.endgame.ui.components.NetworkImage
import com.lj.endgame.ui.theme.EndgameColors
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GamesScreen(
    api: EndgameApi,
    prefs: AppPrefs,
    currentUser: UserProfile?,
    reloadTrigger: Int,
    onOpenGame: (GameItem) -> Unit,
    onOpenServerConfig: () -> Unit,
    onGoLogin: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var subTab by remember { mutableStateOf(0) } // 0 = Games, 1 = News
    var games by remember { mutableStateOf<List<GameItem>>(emptyList()) }
    var categories by remember { mutableStateOf<List<CategoryItem>>(emptyList()) }
    var newsList by remember { mutableStateOf<List<NewsItem>>(emptyList()) }
    var search by remember { mutableStateOf("") }
    var selectedCategoryId by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(true) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    fun loadCatalog() {
        loading = true
        errorMsg = null
        scope.launch {
            val catRes = api.getCategories()
            catRes.onSuccess { categories = it }

            val gamesRes = api.getGames(search = search, categoryId = selectedCategoryId)
            gamesRes.onSuccess {
                games = it
            }.onFailure {
                errorMsg = it.message
            }

            api.getNews().onSuccess { newsList = it }
            loading = false
        }
    }

    LaunchedEffect(reloadTrigger, selectedCategoryId) {
        loadCatalog()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EndgameColors.DeepBg)
    ) {
        // Sub-tabs: Games Catalog | News
        TabRow(
            selectedTabIndex = subTab,
            containerColor = EndgameColors.SurfaceDark,
            contentColor = EndgameColors.ElectricPink
        ) {
            Tab(
                selected = subTab == 0,
                onClick = { subTab = 0 },
                text = { Text("Games Library") },
                icon = { Icon(Icons.Default.SportsEsports, null, Modifier.size(18.dp)) }
            )
            Tab(
                selected = subTab == 1,
                onClick = { subTab = 1 },
                text = { Text("Platform News") },
                icon = { Icon(Icons.Default.Newspaper, null, Modifier.size(18.dp)) }
            )
        }

        if (subTab == 0) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    // Hero Banner
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, EndgameColors.NeonMagenta.copy(alpha = 0.6f))
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    Brush.horizontalGradient(
                                        listOf(Color(0xFF280C49), Color(0xFF4F125E))
                                    )
                                )
                                .padding(16.dp)
                        ) {
                            Text(
                                "GAME ON! — MOBILE PORTAL",
                                color = EndgameColors.CyanAccent,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                "Zero-Download Universal Game Runner",
                                color = EndgameColors.TextPrimary,
                                fontSize = 19.sp,
                                fontWeight = FontWeight.ExtraBold
                            )
                            Text(
                                "HTML5 • Java WASM • Python Pyodide • 3D Three.js",
                                color = EndgameColors.TextMuted,
                                fontSize = 12.sp
                            )
                            if (currentUser == null) {
                                Spacer(modifier = Modifier.height(10.dp))
                                val remaining = (AppPrefs.MAX_GUEST_PLAYS - prefs.getGuestPlays()).coerceAtLeast(0)
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        "Guest passes left: $remaining / ${AppPrefs.MAX_GUEST_PLAYS}",
                                        color = EndgameColors.GoldCoin,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                    TextButton(onClick = onGoLogin) {
                                        Text("Sign In for Unlimited", color = EndgameColors.CyanAccent, fontSize = 12.sp)
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    OutlinedTextField(
                        value = search,
                        onValueChange = { search = it },
                        placeholder = { Text("Search games...") },
                        leadingIcon = { Icon(Icons.Default.Search, null) },
                        trailingIcon = {
                            IconButton(onClick = { loadCatalog() }) {
                                Icon(Icons.Default.Refresh, contentDescription = "Search")
                            }
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                if (categories.isNotEmpty()) {
                    item {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            item {
                                FilterChip(
                                    selected = selectedCategoryId.isEmpty(),
                                    onClick = { selectedCategoryId = "" },
                                    label = { Text("All") }
                                )
                            }
                            items(categories, key = { it.id }) { cat ->
                                FilterChip(
                                    selected = selectedCategoryId == cat.id,
                                    onClick = { selectedCategoryId = cat.id },
                                    label = { Text(cat.name) }
                                )
                            }
                        }
                    }
                }

                if (loading) {
                    item {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(32.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            CircularProgressIndicator(color = EndgameColors.ElectricPink)
                        }
                    }
                } else if (errorMsg != null) {
                    item {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color(0xFF331126)),
                            border = BorderStroke(1.dp, EndgameColors.CrimsonErr)
                        ) {
                            Column(modifier = Modifier.padding(16.dp)) {
                                Text("Could not load catalog", fontWeight = FontWeight.Bold, color = EndgameColors.CrimsonErr)
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(errorMsg!!, color = EndgameColors.TextPrimary, fontSize = 13.sp)
                                Spacer(modifier = Modifier.height(10.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(onClick = { loadCatalog() }) { Text("Retry") }
                                    OutlinedButton(onClick = onOpenServerConfig) { Text("Server Settings") }
                                }
                            }
                        }
                    }
                } else if (games.isEmpty()) {
                    item {
                        Text(
                            "No public games found matching your filter.",
                            color = EndgameColors.TextMuted,
                            modifier = Modifier.padding(24.dp)
                        )
                    }
                } else {
                    items(games, key = { it.id }) { game ->
                        GameCard(
                            game = game,
                            prefs = prefs,
                            httpClient = api.httpClient,
                            onPlayClick = { onOpenGame(game) }
                        )
                    }
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (newsList.isEmpty()) {
                    item {
                        Text("No platform news available.", color = EndgameColors.TextMuted)
                    }
                } else {
                    items(newsList, key = { it.id }) { post ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                            border = BorderStroke(1.dp, EndgameColors.CardBorder)
                        ) {
                            Column {
                                NetworkImage(
                                    url = prefs.resolveAssetUrl(post.image_url),
                                    contentDescription = post.title,
                                    httpClient = api.httpClient,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(130.dp)
                                )
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Text(post.category.uppercase(), color = EndgameColors.CyanAccent, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(post.title, color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                                    Spacer(modifier = Modifier.height(6.dp))
                                    Text(post.summary.ifBlank { post.content }, color = EndgameColors.TextMuted, fontSize = 13.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
