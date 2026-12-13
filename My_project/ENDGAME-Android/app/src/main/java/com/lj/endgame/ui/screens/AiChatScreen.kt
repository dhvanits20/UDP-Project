package com.lj.endgame.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.lj.endgame.data.api.EndgameApi
import com.lj.endgame.data.model.ChatGameCard
import com.lj.endgame.data.model.GameItem
import com.lj.endgame.ui.theme.EndgameColors
import kotlinx.coroutines.launch

data class ChatUiMessage(
    val isUser: Boolean,
    val text: String,
    val recommendations: List<ChatGameCard> = emptyList()
)

@Composable
fun AiChatScreen(
    api: EndgameApi,
    onOpenGame: (GameItem) -> Unit
) {
    val scope = rememberCoroutineScope()
    var input by remember { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    var messages by remember {
        mutableStateOf(
            listOf(
                ChatUiMessage(
                    isUser = false,
                    text = "Hey! I'm ENDGAME AI. Tell me your mood or what kind of game you feel like playing today, and I'll pick the best matches from our library!"
                )
            )
        )
    }

    val quickMoods = listOf("I'm bored", "Something competitive", "Chill & relaxing", "Exciting action", "Brain puzzle")

    fun send(textToSend: String) {
        val clean = textToSend.trim()
        if (clean.isEmpty() || sending) return
        messages = messages + ChatUiMessage(isUser = true, text = clean)
        input = ""
        sending = true
        scope.launch {
            api.sendChatMessage(clean)
                .onSuccess { res ->
                    messages = messages + ChatUiMessage(
                        isUser = false,
                        text = res.reply.ifBlank { "Here are some picks for you!" },
                        recommendations = res.games
                    )
                }
                .onFailure { err ->
                    messages = messages + ChatUiMessage(
                        isUser = false,
                        text = err.message ?: "Could not reach ENDGAME AI right now."
                    )
                }
            sending = false
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EndgameColors.DeepBg)
    ) {
        Surface(color = EndgameColors.SurfaceDark) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(14.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(Icons.Default.AutoAwesome, null, tint = EndgameColors.CyanAccent)
                Spacer(modifier = Modifier.width(8.dp))
                Column {
                    Text("ENDGAME AI Recommender", color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    Text("Gemini-powered mood & genre assistant", color = EndgameColors.TextMuted, fontSize = 11.sp)
                }
            }
        }

        LazyRow(
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(quickMoods) { mood ->
                AssistChip(
                    onClick = { send(mood) },
                    label = { Text(mood, fontSize = 12.sp) }
                )
            }
        }

        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            contentPadding = PaddingValues(vertical = 8.dp)
        ) {
            items(messages) { msg ->
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = if (msg.isUser) Alignment.End else Alignment.Start
                ) {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = if (msg.isUser) EndgameColors.ElectricPink else EndgameColors.CardDark,
                        border = if (msg.isUser) null else BorderStroke(1.dp, EndgameColors.CardBorder),
                        modifier = Modifier.widthIn(max = 310.dp)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(msg.text, color = Color.White, fontSize = 13.sp)
                            if (msg.recommendations.isNotEmpty()) {
                                Spacer(modifier = Modifier.height(8.dp))
                                msg.recommendations.forEach { rec ->
                                    OutlinedButton(
                                        onClick = {
                                            onOpenGame(
                                                GameItem(
                                                    id = rec.id,
                                                    title = rec.title,
                                                    description = rec.description,
                                                    image_url = rec.image_url
                                                )
                                            )
                                        },
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(top = 4.dp),
                                        shape = RoundedCornerShape(8.dp)
                                    ) {
                                        Text("Play ${rec.title}", color = EndgameColors.CyanAccent, fontSize = 12.sp)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        Surface(color = EndgameColors.SurfaceDark) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it },
                    placeholder = { Text("Ask for a game recommendation...") },
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(8.dp))
                IconButton(
                    onClick = { send(input) },
                    enabled = !sending && input.isNotBlank()
                ) {
                    Icon(Icons.Default.Send, contentDescription = "Send", tint = EndgameColors.ElectricPink)
                }
            }
        }
    }
}
