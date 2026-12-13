package com.lj.endgame.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.lj.endgame.data.api.EndgameApi
import com.lj.endgame.data.model.GameItem
import com.lj.endgame.data.model.ScoreItem
import com.lj.endgame.ui.theme.EndgameColors
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LeaderboardScreen(
    api: EndgameApi,
    reloadTrigger: Int
) {
    val scope = rememberCoroutineScope()
    var scores by remember { mutableStateOf<List<ScoreItem>>(emptyList()) }
    var games by remember { mutableStateOf<List<GameItem>>(emptyList()) }
    var selectedGameId by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(true) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    fun loadScores() {
        loading = true
        errorMsg = null
        scope.launch {
            if (games.isEmpty()) {
                api.getGames().onSuccess { games = it }
            }
            api.getTopScores(gameId = selectedGameId, limit = 30)
                .onSuccess { scores = it }
                .onFailure { errorMsg = it.message }
            loading = false
        }
    }

    LaunchedEffect(reloadTrigger, selectedGameId) {
        loadScores()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EndgameColors.DeepBg)
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.EmojiEvents, contentDescription = null, tint = EndgameColors.GoldCoin)
                Spacer(modifier = Modifier.width(8.dp))
                Text("Global Leaderboard", color = EndgameColors.TextPrimary, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp)
            }
            IconButton(onClick = { loadScores() }) {
                Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = EndgameColors.CyanAccent)
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            item {
                FilterChip(
                    selected = selectedGameId == null,
                    onClick = { selectedGameId = null },
                    label = { Text("All Games") }
                )
            }
            items(games, key = { it.id }) { g ->
                FilterChip(
                    selected = selectedGameId == g.id,
                    onClick = { selectedGameId = g.id },
                    label = { Text(g.title) }
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (loading) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = EndgameColors.ElectricPink)
            }
        } else if (errorMsg != null) {
            Text(errorMsg!!, color = EndgameColors.CrimsonErr)
        } else if (scores.isEmpty()) {
            Text("No scores recorded yet. Play a game to set the first record!", color = EndgameColors.TextMuted)
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                itemsIndexed(scores) { index, item ->
                    val rankColor = when (index) {
                        0 -> Color(0xFFFFD700)
                        1 -> Color(0xFFC0C0C0)
                        2 -> Color(0xFFCD7F32)
                        else -> EndgameColors.CardBorder
                    }
                    Card(
                        colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                        border = BorderStroke(1.dp, if (index < 3) rankColor else EndgameColors.CardBorder),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = rankColor.copy(alpha = 0.2f),
                                border = BorderStroke(1.dp, rankColor),
                                modifier = Modifier.size(36.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Text("#${index + 1}", color = if (index < 3) rankColor else EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                }
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(item.user_id?.name ?: "Player", color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                    if (item.user_id?.vip_badge == true) {
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text("VIP", color = EndgameColors.GoldCoin, fontSize = 10.sp, fontWeight = FontWeight.ExtraBold)
                                    }
                                }
                                Text(item.game_id?.title ?: "Arcade", color = EndgameColors.CyanAccent, fontSize = 12.sp)
                            }
                            Text(
                                "${item.score} pts",
                                color = EndgameColors.GoldCoin,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 16.sp
                            )
                        }
                    }
                }
            }
        }
    }
}
