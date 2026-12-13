package com.lj.endgame.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.lj.endgame.data.api.EndgameApi
import com.lj.endgame.data.model.*
import com.lj.endgame.data.prefs.AppPrefs
import com.lj.endgame.ui.components.NetworkImage
import com.lj.endgame.ui.theme.EndgameColors
import kotlinx.coroutines.launch

private val AVATAR_PRESETS = listOf(
    "Astro Pilot" to "/assets/avatars/astro-pilot.svg",
    "Cyber Ninja" to "/assets/avatars/cyber-ninja.svg",
    "Dragon Ace" to "/assets/avatars/dragon-ace.svg",
    "Mecha Wolf" to "/assets/avatars/mecha-wolf.svg",
    "Neon Bot" to "/assets/avatars/neon-bot.svg",
    "Pixel Knight" to "/assets/avatars/pixel-knight.svg",
    "Retro Ghost" to "/assets/avatars/retro-ghost.svg",
    "Shadow Mage" to "/assets/avatars/shadow-mage.svg"
)

@Composable
fun ProfileDashboardScreen(
    api: EndgameApi,
    prefs: AppPrefs,
    currentUser: UserProfile?,
    reloadTrigger: Int,
    onAuthSuccess: (UserProfile) -> Unit,
    onLogout: () -> Unit,
    onOpenSandboxUrl: (title: String, url: String) -> Unit
) {
    if (currentUser == null) {
        AuthGateSection(api = api, prefs = prefs, onAuthSuccess = onAuthSuccess)
    } else {
        AuthenticatedDashboardSection(
            api = api,
            prefs = prefs,
            user = currentUser,
            reloadTrigger = reloadTrigger,
            onUserUpdated = onAuthSuccess,
            onLogout = onLogout,
            onOpenSandboxUrl = onOpenSandboxUrl
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AuthGateSection(
    api: EndgameApi,
    prefs: AppPrefs,
    onAuthSuccess: (UserProfile) -> Unit
) {
    val scope = rememberCoroutineScope()
    var mode by remember { mutableStateOf("login") } // login | register | forgot
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var registerAsDev by remember { mutableStateOf(false) }
    var studioName by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var isError by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(EndgameColors.DeepBg)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = when (mode) {
                    "register" -> "Create ENDGAME Account"
                    "forgot" -> "Recover Password"
                    else -> "Sign In to ENDGAME"
                },
                color = EndgameColors.TextPrimary,
                fontWeight = FontWeight.ExtraBold,
                fontSize = 22.sp
            )
            Text(
                text = "Server: ${prefs.getApiBaseUrl()}",
                color = EndgameColors.CyanAccent,
                fontSize = 12.sp
            )
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = mode == "login", onClick = { mode = "login"; message = null }, label = { Text("Login") })
                FilterChip(selected = mode == "register", onClick = { mode = "register"; message = null }, label = { Text("Register") })
                FilterChip(selected = mode == "forgot", onClick = { mode = "forgot"; message = null }, label = { Text("Forgot Password") })
            }
        }

        if (message != null) {
            item {
                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = if (isError) Color(0xFF3A1226) else Color(0xFF15382B)
                    ),
                    border = BorderStroke(1.dp, if (isError) EndgameColors.CrimsonErr else EndgameColors.EmeraldOk)
                ) {
                    Text(
                        text = message!!,
                        color = Color.White,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                border = BorderStroke(1.dp, EndgameColors.CardBorder),
                shape = RoundedCornerShape(16.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    if (mode == "register") {
                        OutlinedTextField(
                            value = name,
                            onValueChange = { name = it },
                            label = { Text("Full Name") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(checked = registerAsDev, onCheckedChange = { registerAsDev = it })
                            Text("Register as Game Developer", color = EndgameColors.TextPrimary, fontSize = 13.sp)
                        }
                        if (registerAsDev) {
                            OutlinedTextField(
                                value = studioName,
                                onValueChange = { studioName = it },
                                label = { Text("Studio Name (Optional)") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }

                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Email Address") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (mode != "forgot") {
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Password") },
                            visualTransformation = PasswordVisualTransformation(),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Button(
                        enabled = !busy,
                        onClick = {
                            busy = true
                            message = null
                            isError = false
                            scope.launch {
                                when (mode) {
                                    "login" -> {
                                        api.login(email.trim(), password).onSuccess { u ->
                                            val tok = u.token.orEmpty()
                                            if (tok.isNotBlank()) prefs.saveSession(tok, u)
                                            onAuthSuccess(u)
                                        }.onFailure {
                                            isError = true
                                            message = it.message
                                        }
                                    }
                                    "register" -> {
                                        val role = if (registerAsDev) "developer" else "player"
                                        api.register(name.trim(), email.trim(), password, role, studioName.trim().ifEmpty { null })
                                            .onSuccess { u ->
                                                val tok = u.token.orEmpty()
                                                if (tok.isNotBlank()) prefs.saveSession(tok, u)
                                                onAuthSuccess(u)
                                            }.onFailure {
                                                isError = true
                                                message = it.message
                                            }
                                    }
                                    "forgot" -> {
                                        api.forgotPassword(email.trim()).onSuccess { res ->
                                            isError = false
                                            message = res.message ?: "If that account exists, a password reset email has been dispatched."
                                        }.onFailure {
                                            isError = true
                                            message = it.message
                                        }
                                    }
                                }
                                busy = false
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
                    ) {
                        Text(
                            text = when {
                                busy -> "Please wait..."
                                mode == "register" -> "REGISTER ACCOUNT"
                                mode == "forgot" -> "SEND RESET LINK"
                                else -> "SIGN IN"
                            },
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }

        if (mode == "login") {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = EndgameColors.SurfaceDark),
                    border = BorderStroke(1.dp, EndgameColors.CardBorder)
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Quick Demo Fill (Built-in Accounts)", color = EndgameColors.CyanAccent, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = { email = "developer@endgame.com"; password = "password123" }) {
                                Text("Developer", fontSize = 12.sp)
                            }
                            OutlinedButton(onClick = { email = "admin@endgame.com"; password = "password123" }) {
                                Text("Super Admin", fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AuthenticatedDashboardSection(
    api: EndgameApi,
    prefs: AppPrefs,
    user: UserProfile,
    reloadTrigger: Int,
    onUserUpdated: (UserProfile) -> Unit,
    onLogout: () -> Unit,
    onOpenSandboxUrl: (title: String, url: String) -> Unit
) {
    val scope = rememberCoroutineScope()
    var dashboard by remember { mutableStateOf<UserDashboardResponse?>(null) }
    var devDashboard by remember { mutableStateOf<DeveloperDashboardResponse?>(null) }
    var adminDashboard by remember { mutableStateOf<AdminDashboardResponse?>(null) }
    var adminSubmissions by remember { mutableStateOf<List<GameSubmissionItem>>(emptyList()) }
    var statusMsg by remember { mutableStateOf<String?>(null) }
    var subTab by remember { mutableStateOf(0) } // 0 = Profile & Rewards, 1 = Role Portal (Dev/Admin)
    var rejectTarget by remember { mutableStateOf<GameSubmissionItem?>(null) }
    var rejectReason by remember { mutableStateOf("") }

    fun loadAll() {
        scope.launch {
            api.getUserDashboard().onSuccess { res ->
                dashboard = res
                res.user?.let { fresh ->
                    val merged = fresh.copy(token = user.token ?: prefs.getToken())
                    prefs.updateUser(merged)
                    onUserUpdated(merged)
                }
            }
            if (user.role == "developer") {
                api.getDeveloperDashboard().onSuccess { devDashboard = it }
            }
            if (user.role == "admin") {
                api.getAdminDashboard().onSuccess { adminDashboard = it }
                api.getAdminSubmissions().onSuccess { adminSubmissions = it }
            }
        }
    }

    LaunchedEffect(user.id, reloadTrigger) {
        loadAll()
    }

    if (rejectTarget != null) {
        AlertDialog(
            onDismissRequest = { rejectTarget = null },
            containerColor = EndgameColors.SurfaceDark,
            title = { Text("Reject Submission", color = EndgameColors.TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Provide feedback for \"${rejectTarget!!.title}\":", color = EndgameColors.TextMuted, fontSize = 13.sp)
                    OutlinedTextField(
                        value = rejectReason,
                        onValueChange = { rejectReason = it },
                        label = { Text("Reason / Feedback") }
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val target = rejectTarget!!
                        rejectTarget = null
                        scope.launch {
                            api.rejectSubmission(target.id, rejectReason.trim())
                                .onSuccess { res ->
                                    statusMsg = res.message ?: "Rejected & developer notified"
                                    rejectReason = ""
                                    loadAll()
                                }
                                .onFailure { statusMsg = it.message }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.CrimsonErr)
                ) { Text("Confirm Reject") }
            },
            dismissButton = { TextButton(onClick = { rejectTarget = null }) { Text("Cancel") } }
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EndgameColors.DeepBg)
    ) {
        if (user.role == "developer" || user.role == "admin") {
            TabRow(
                selectedTabIndex = subTab,
                containerColor = EndgameColors.SurfaceDark,
                contentColor = EndgameColors.ElectricPink
            ) {
                Tab(selected = subTab == 0, onClick = { subTab = 0 }, text = { Text("Player & Rewards") })
                Tab(
                    selected = subTab == 1,
                    onClick = { subTab = 1 },
                    text = {
                        val badge = if (user.role == "developer") {
                            devDashboard?.unreadNotificationsCount?.takeIf { it > 0 }?.let { " ($it)" } ?: ""
                        } else {
                            adminSubmissions.count { it.status == "pending" }.takeIf { it > 0 }?.let { " ($it)" } ?: ""
                        }
                        Text(if (user.role == "admin") "Admin Control$badge" else "Dev Studio$badge")
                    }
                )
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (statusMsg != null) {
                item {
                    Surface(
                        color = Color(0xFF1E2D3D),
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, EndgameColors.CyanAccent)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(statusMsg!!, color = Color.White, fontSize = 12.sp, modifier = Modifier.weight(1f))
                            TextButton(onClick = { statusMsg = null }) { Text("OK") }
                        }
                    }
                }
            }

            if (subTab == 0) {
                // User Header Card
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                        border = BorderStroke(
                            if (user.active_avatar_border) 2.dp else 1.dp,
                            if (user.active_avatar_border) EndgameColors.CyanAccent else EndgameColors.CardBorder
                        ),
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(58.dp)
                                    .clip(CircleShape)
                                    .background(EndgameColors.SurfaceDark),
                                contentAlignment = Alignment.Center
                            ) {
                                if (user.avatar.isNotBlank() && !user.avatar.endsWith(".svg")) {
                                    NetworkImage(
                                        url = prefs.resolveAssetUrl(user.avatar),
                                        contentDescription = user.name,
                                        httpClient = api.httpClient,
                                        modifier = Modifier.fillMaxSize()
                                    )
                                } else {
                                    Text(
                                        text = user.name.take(1).uppercase(),
                                        color = EndgameColors.ElectricPink,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 24.sp
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(user.name, color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                                    if (user.vip_badge) {
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text("VIP", color = EndgameColors.GoldCoin, fontWeight = FontWeight.ExtraBold, fontSize = 11.sp)
                                    }
                                }
                                Text("${user.email} • ${user.role.uppercase()}", color = EndgameColors.TextMuted, fontSize = 12.sp)
                                Spacer(modifier = Modifier.height(4.dp))
                                Text("🪙 ${user.coins} Gamer Coins", color = EndgameColors.GoldCoin, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            }
                            IconButton(onClick = onLogout) {
                                Icon(Icons.Default.Logout, contentDescription = "Logout", tint = EndgameColors.CrimsonErr)
                            }
                        }
                    }
                }

                // Avatar Selection Presets
                item {
                    Text("Avatar Preset", color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    Spacer(modifier = Modifier.height(6.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(AVATAR_PRESETS) { (label, path) ->
                            FilterChip(
                                selected = user.avatar == path,
                                onClick = {
                                    scope.launch {
                                        api.updateProfile(avatar = path)
                                            .onSuccess { updated ->
                                                val merged = updated.copy(token = user.token ?: prefs.getToken())
                                                prefs.updateUser(merged)
                                                onUserUpdated(merged)
                                                statusMsg = "Avatar updated to $label"
                                            }
                                            .onFailure { statusMsg = it.message }
                                    }
                                },
                                label = { Text(label, fontSize = 12.sp) }
                            )
                        }
                    }
                }

                // Achievements
                val dash = dashboard
                if (dash != null) {
                    val unlockedIds = dash.userAchievements.map { it.achievement_id }.toSet()
                    item {
                        Text(
                            "Achievements (${unlockedIds.size} / ${dash.achievements.size})",
                            color = EndgameColors.TextPrimary,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp
                        )
                    }
                    items(dash.achievements, key = { it.id }) { ach ->
                        val earned = unlockedIds.contains(ach.id)
                        Card(
                            colors = CardDefaults.cardColors(
                                containerColor = if (earned) Color(0xFF28174D) else EndgameColors.SurfaceDark
                            ),
                            border = BorderStroke(1.dp, if (earned) EndgameColors.GoldCoin else EndgameColors.CardBorder)
                        ) {
                            Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(ach.icon, fontSize = 22.sp)
                                Spacer(modifier = Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(ach.title, color = if (earned) EndgameColors.GoldCoin else EndgameColors.TextPrimary, fontWeight = FontWeight.Bold)
                                    Text(ach.description, color = EndgameColors.TextMuted, fontSize = 12.sp)
                                }
                                Text(
                                    if (earned) "UNLOCKED" else "LOCKED",
                                    color = if (earned) EndgameColors.EmeraldOk else EndgameColors.TextMuted,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    // Rewards Shop
                    item {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text("Gamer Coins Rewards Shop", color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    }
                    items(dash.rewards, key = { it.id }) { reward ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                            border = BorderStroke(1.dp, EndgameColors.CardBorder)
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(reward.icon, fontSize = 24.sp)
                                Spacer(modifier = Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(reward.title, color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold)
                                    Text(reward.description, color = EndgameColors.TextMuted, fontSize = 12.sp)
                                    Text("Cost: 🪙 ${reward.cost}", color = EndgameColors.GoldCoin, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                }
                                Button(
                                    onClick = {
                                        scope.launch {
                                            api.redeemReward(reward.id)
                                                .onSuccess { res ->
                                                    statusMsg = res.message ?: "Redeemed!"
                                                    loadAll()
                                                }
                                                .onFailure { statusMsg = it.message }
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.NeonMagenta)
                                ) {
                                    Text("Redeem", fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
            } else if (user.role == "developer") {
                val dev = devDashboard
                if (dev != null) {
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            StatBox("Games", dev.totalGames.toString(), Modifier.weight(1f))
                            StatBox("Plays", dev.totalPlays.toString(), Modifier.weight(1f))
                            StatBox("Pending", dev.pendingSubmissions.toString(), Modifier.weight(1f))
                        }
                    }

                    item {
                        Text(
                            "Notifications (${dev.unreadNotificationsCount} unread)",
                            color = EndgameColors.TextPrimary,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp
                        )
                    }

                    if (dev.notifications.isEmpty()) {
                        item { Text("No notifications yet.", color = EndgameColors.TextMuted, fontSize = 13.sp) }
                    } else {
                        items(dev.notifications, key = { it.id }) { notif ->
                            val tint = when (notif.type) {
                                "approved" -> EndgameColors.EmeraldOk
                                "rejected", "removed" -> EndgameColors.CrimsonErr
                                else -> EndgameColors.CyanAccent
                            }
                            Card(
                                colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                                border = BorderStroke(1.dp, tint.copy(alpha = if (notif.read) 0.3f else 0.9f))
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(notif.title, color = tint, fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.weight(1f))
                                        if (!notif.read) {
                                            TextButton(onClick = {
                                                scope.launch {
                                                    api.markNotificationRead(notif.id).onSuccess { loadAll() }
                                                }
                                            }) {
                                                Text("Mark Read", fontSize = 11.sp)
                                            }
                                        }
                                    }
                                    Text(notif.message, color = EndgameColors.TextPrimary, fontSize = 12.sp)
                                }
                            }
                        }
                    }

                    item {
                        Text("My Submissions (${dev.mySubmissions.size})", color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    }
                    items(dev.mySubmissions, key = { it.id }) { sub ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = EndgameColors.SurfaceDark),
                            border = BorderStroke(1.dp, EndgameColors.CardBorder)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text(sub.title, color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold)
                                    Text(sub.status.uppercase(), color = EndgameColors.CyanAccent, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                                if (!sub.admin_feedback.isNullOrBlank()) {
                                    Text("Feedback: ${sub.admin_feedback}", color = EndgameColors.GoldCoin, fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
            } else if (user.role == "admin") {
                val adm = adminDashboard
                if (adm != null) {
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            StatBox("Games", adm.totalGames.toString(), Modifier.weight(1f))
                            StatBox("Players", adm.totalPlayers.toString(), Modifier.weight(1f))
                            StatBox("Pending", adm.pendingSubmissions.toString(), Modifier.weight(1f))
                        }
                    }
                }

                item {
                    Text(
                        "Developer Submissions Queue (${adminSubmissions.size})",
                        color = EndgameColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp
                    )
                }

                items(adminSubmissions, key = { it.id }) { sub ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                        border = BorderStroke(1.dp, EndgameColors.CardBorder)
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(sub.title, color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                                Text(
                                    sub.status.uppercase(),
                                    color = when (sub.status) {
                                        "approved" -> EndgameColors.EmeraldOk
                                        "rejected" -> EndgameColors.CrimsonErr
                                        else -> EndgameColors.GoldCoin
                                    },
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            Text("By ${sub.developer_name} (${sub.developer_email})", color = EndgameColors.CyanAccent, fontSize = 12.sp)
                            Text(sub.description, color = EndgameColors.TextMuted, fontSize = 12.sp, maxLines = 2)

                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    onClick = {
                                        scope.launch {
                                            api.prepareSubmissionPreview(sub.id)
                                                .onSuccess { prepared ->
                                                    val entry = prefs.resolveAssetUrl(prepared.game_entry_point)
                                                    if (entry != null) {
                                                        onOpenSandboxUrl("Review: ${prepared.title}", entry)
                                                    } else {
                                                        statusMsg = "No browser-playable preview path for ${prepared.title}"
                                                    }
                                                }
                                                .onFailure { statusMsg = it.message }
                                        }
                                    }
                                ) {
                                    Text("Play & Test", fontSize = 11.sp)
                                }
                                if (sub.status == "pending") {
                                    Button(
                                        onClick = {
                                            scope.launch {
                                                api.approveSubmission(sub.id)
                                                    .onSuccess { res ->
                                                        statusMsg = res.message ?: "Approved!"
                                                        loadAll()
                                                    }
                                                    .onFailure { statusMsg = it.message }
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.EmeraldOk)
                                    ) {
                                        Text("Approve", color = EndgameColors.DeepBg, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                    }
                                    Button(
                                        onClick = { rejectTarget = sub },
                                        colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.CrimsonErr)
                                    ) {
                                        Text("Reject", fontSize = 11.sp)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatBox(label: String, value: String, modifier: Modifier = Modifier) {
    Card(
        modifier = modifier,
        colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
        border = BorderStroke(1.dp, EndgameColors.CardBorder)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(value, color = EndgameColors.CyanAccent, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
            Text(label, color = EndgameColors.TextMuted, fontSize = 11.sp)
        }
    }
}
