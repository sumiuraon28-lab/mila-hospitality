package com.example.ai

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.EventAvailable
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.ConsultancyService
import com.example.data.ConsultationServiceType
import com.example.data.ContactDetails
import com.example.data.HospitalityRole
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoal
import com.example.ui.theme.MilaCharcoalDeep
import com.example.ui.theme.MilaCharcoalElevated
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaEmerald
import com.example.ui.theme.MilaGoldMuted
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaWarmStone

private val starterPrompts = listOf(
    "I have a new hospitality idea — where do I start?",
    "How can MILA help grow my property or brand?",
    "I want to elevate our menu, team, or guest experience",
    "I'd like to speak with a MILA consultant"
)

/**
 * Luxury obsidian-and-gold floating "Ask MILA" concierge button shown on main screens.
 * Isolated here so the entire AI feature can be added or removed cleanly.
 */
@Composable
fun MilaAiConciergeFab(
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val pillShape = RoundedCornerShape(30.dp)
    val goldBorderBrush = Brush.linearGradient(
        colors = listOf(
            MilaChampagneGold,
            MilaGoldMuted,
            MilaChampagneGold
        )
    )
    val surfaceGradient = Brush.horizontalGradient(
        colors = listOf(
            MilaCharcoalDeep,
            MilaCharcoalElevated
        )
    )

    Surface(
        onClick = onClick,
        shape = pillShape,
        color = Color.Transparent,
        shadowElevation = 10.dp,
        border = BorderStroke(1.25.dp, goldBorderBrush),
        modifier = modifier
            .heightIn(min = 52.dp)
            .testTag("fab_ask_mila_ai")
    ) {
        Row(
            modifier = Modifier
                .background(surfaceGradient, pillShape)
                .padding(start = 8.dp, end = 16.dp, top = 7.dp, bottom = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            MilaConciergeCrestAvatar(size = 36.dp)

            Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                Text(
                    text = "CONCIERGE",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontSize = 9.sp,
                        letterSpacing = 1.6.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = MilaChampagneGold
                )
                Text(
                    text = stringResource(R.string.ai_concierge_fab_label),
                    style = MaterialTheme.typography.labelLarge.copy(
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = 0.3.sp
                    ),
                    color = MilaIvory
                )
            }
        }
    }
}

@Composable
private fun MilaConciergeCrestAvatar(
    size: Dp,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Image(
            painter = painterResource(id = R.drawable.ic_launcher_crest_1795637231719),
            contentDescription = stringResource(R.string.ai_concierge_title),
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .clip(CircleShape)
                .border(1.dp, MilaChampagneGold.copy(alpha = 0.85f), CircleShape)
        )
        Box(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .size(10.dp)
                .clip(CircleShape)
                .background(MilaCharcoalDeep)
                .padding(1.5.dp)
                .clip(CircleShape)
                .background(MilaEmerald)
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MilaConciergeScreen(
    viewModel: MilaConciergeViewModel,
    services: List<ConsultancyService>,
    vacancies: List<HospitalityRole>,
    contactDetails: ContactDetails,
    userContext: AiChatUserContext,
    onRequestConsultation: (ConsultationServiceType) -> Unit,
    onBack: () -> Unit
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    var inputText by rememberSaveable { mutableStateOf("") }
    val listState = rememberLazyListState()

    LaunchedEffect(services, vacancies, contactDetails) {
        viewModel.syncCatalog(services, vacancies, contactDetails)
    }

    LaunchedEffect(uiState.messages.size, uiState.messages.lastOrNull()?.text?.length) {
        if (uiState.messages.isNotEmpty()) {
            listState.animateScrollToItem(uiState.messages.lastIndex)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MilaCharcoal)
            .imePadding()
    ) {
        // Luxury Concierge Header
        Surface(
            color = MilaCharcoalDeep,
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("ai_concierge_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = stringResource(R.string.ai_concierge_back),
                        tint = MilaIvory
                    )
                }

                MilaConciergeCrestAvatar(size = 40.dp)

                Spacer(modifier = Modifier.width(12.dp))

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.ai_concierge_title),
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                        color = MilaIvory
                    )
                    Text(
                        text = stringResource(R.string.ai_concierge_subtitle),
                        style = MaterialTheme.typography.bodySmall,
                        color = MilaChampagneGold
                    )
                }

                if (uiState.messages.isNotEmpty()) {
                    IconButton(
                        onClick = { viewModel.startNewSession() },
                        enabled = !uiState.isGenerating,
                        modifier = Modifier.testTag("ai_concierge_clear_button")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Refresh,
                            contentDescription = stringResource(R.string.ai_concierge_clear),
                            tint = MilaWarmStone
                        )
                    }
                }
            }
        }

        HorizontalDivider(color = MilaChampagneGold.copy(alpha = 0.2f))

        // Conversation Feed or Welcome Empty State
        LazyColumn(
            state = listState,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .testTag("ai_concierge_message_list"),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (uiState.messages.isEmpty()) {
                item(key = "welcome_card") {
                    Surface(
                        color = MilaCharcoalSurface,
                        shape = RoundedCornerShape(20.dp),
                        border = BorderStroke(1.dp, MilaChampagneGold.copy(alpha = 0.3f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(20.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.AutoAwesome,
                                    contentDescription = null,
                                    tint = MilaChampagneGold,
                                    modifier = Modifier.size(20.dp)
                                )
                                Text(
                                    text = "WELCOME TO MILA",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MilaChampagneGold
                                )
                            }

                            Text(
                                text = stringResource(R.string.ai_concierge_welcome_title),
                                style = MaterialTheme.typography.titleLarge,
                                color = MilaIvory
                            )

                            Text(
                                text = stringResource(R.string.ai_concierge_welcome_body),
                                style = MaterialTheme.typography.bodyMedium,
                                color = MilaWarmStone
                            )

                            HorizontalDivider(color = MilaChampagneGold.copy(alpha = 0.15f))

                            Text(
                                text = "Start a Conversation",
                                style = MaterialTheme.typography.labelMedium,
                                color = MilaChampagneGold
                            )

                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                starterPrompts.forEachIndexed { index, prompt ->
                                    AssistChip(
                                        onClick = { viewModel.sendMessage(prompt, userContext) },
                                        label = {
                                            Text(
                                                text = prompt,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MilaIvory
                                            )
                                        },
                                        colors = AssistChipDefaults.assistChipColors(
                                            containerColor = MilaCharcoalElevated,
                                            labelColor = MilaIvory
                                        ),
                                        border = BorderStroke(1.dp, MilaChampagneGold.copy(alpha = 0.35f)),
                                        modifier = Modifier.testTag("ai_starter_chip_$index")
                                    )
                                }
                            }
                        }
                    }
                }
            } else {
                items(items = uiState.messages, key = { it.id }) { msg ->
                    ConciergeBubble(
                        message = msg,
                        onRequestConsultation = onRequestConsultation
                    )
                }
            }
        }

        // Transparent Error Banner (No mock responses)
        uiState.errorMessage?.let { errorText ->
            Surface(
                color = MaterialTheme.colorScheme.errorContainer,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 6.dp)
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = errorText,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.weight(1f)
                    )
                    uiState.lastFailedPrompt?.let { retryPrompt ->
                        TextButton(
                            onClick = { viewModel.sendMessage(retryPrompt, userContext) },
                            modifier = Modifier.testTag("ai_concierge_retry_button")
                        ) {
                            Text(
                                text = "Retry",
                                color = MaterialTheme.colorScheme.onErrorContainer,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }
            }
        }

        // Bottom Message Composer
        Surface(
            color = MilaCharcoalDeep,
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = inputText,
                    onValueChange = { inputText = it },
                    placeholder = {
                        Text(
                            text = stringResource(R.string.ai_concierge_input_placeholder),
                            style = MaterialTheme.typography.bodyMedium,
                            color = MilaWarmStone
                        )
                    },
                    maxLines = 4,
                    enabled = !uiState.isGenerating,
                    keyboardOptions = KeyboardOptions(
                        capitalization = KeyboardCapitalization.Sentences,
                        imeAction = ImeAction.Send
                    ),
                    keyboardActions = KeyboardActions(
                        onSend = {
                            if (inputText.isNotBlank() && !uiState.isGenerating) {
                                val toSend = inputText
                                inputText = ""
                                viewModel.sendMessage(toSend, userContext)
                            }
                        }
                    ),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = MilaChampagneGold,
                        unfocusedBorderColor = MilaWarmStone.copy(alpha = 0.4f),
                        focusedTextColor = MilaIvory,
                        unfocusedTextColor = MilaIvory,
                        cursorColor = MilaChampagneGold,
                        focusedContainerColor = MilaCharcoalSurface,
                        unfocusedContainerColor = MilaCharcoalSurface
                    ),
                    shape = RoundedCornerShape(24.dp),
                    modifier = Modifier
                        .weight(1f)
                        .testTag("ai_concierge_input")
                )

                Button(
                    onClick = {
                        if (inputText.isNotBlank() && !uiState.isGenerating) {
                            val toSend = inputText
                            inputText = ""
                            viewModel.sendMessage(toSend, userContext)
                        }
                    },
                    enabled = inputText.isNotBlank() && !uiState.isGenerating,
                    shape = CircleShape,
                    contentPadding = PaddingValues(0.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MilaChampagneGold,
                        contentColor = MilaCharcoalDeep,
                        disabledContainerColor = MilaCharcoalElevated,
                        disabledContentColor = MilaWarmStone
                    ),
                    modifier = Modifier
                        .size(48.dp)
                        .testTag("ai_concierge_send_button")
                ) {
                    if (uiState.isGenerating) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            strokeWidth = 2.dp,
                            color = MilaChampagneGold
                        )
                    } else {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.Send,
                            contentDescription = stringResource(R.string.ai_concierge_send),
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ConciergeBubble(
    message: ConciergeMessage,
    onRequestConsultation: (ConsultationServiceType) -> Unit
) {
    val alignment = if (message.isUser) Alignment.End else Alignment.Start

    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = alignment
    ) {
        Surface(
            color = if (message.isUser) MilaCharcoalElevated else MilaCharcoalSurface,
            shape = RoundedCornerShape(
                topStart = 18.dp,
                topEnd = 18.dp,
                bottomStart = if (message.isUser) 18.dp else 4.dp,
                bottomEnd = if (message.isUser) 4.dp else 18.dp
            ),
            border = BorderStroke(
                width = 1.dp,
                color = if (message.isUser) {
                    MilaChampagneGold.copy(alpha = 0.55f)
                } else {
                    MilaChampagneGold.copy(alpha = 0.22f)
                }
            ),
            modifier = Modifier.widthIn(max = 340.dp)
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (!message.isUser) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = null,
                            tint = MilaChampagneGold,
                            modifier = Modifier.size(14.dp)
                        )
                        Text(
                            text = "MILA AI CONCIERGE",
                            style = MaterialTheme.typography.labelSmall,
                            color = MilaChampagneGold
                        )
                    }
                }

                if (message.text.isBlank() && message.isStreaming) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(14.dp),
                            strokeWidth = 2.dp,
                            color = MilaChampagneGold
                        )
                        Text(
                            text = "Preparing your hospitality guidance…",
                            style = MaterialTheme.typography.bodySmall,
                            color = MilaWarmStone
                        )
                    }
                } else if (message.isUser) {
                    Text(
                        text = message.text,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MilaIvory
                    )
                } else {
                    Text(
                        text = buildFormattedConciergeText(message.text),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MilaIvory
                    )
                }

                if (!message.isUser && !message.isStreaming && message.recommendedService != null) {
                    Spacer(modifier = Modifier.height(2.dp))
                    OutlinedButton(
                        onClick = { onRequestConsultation(message.recommendedService) },
                        border = BorderStroke(1.dp, MilaChampagneGold),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                        modifier = Modifier.testTag("ai_book_consultation_cta")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.EventAvailable,
                            contentDescription = null,
                            tint = MilaChampagneGold,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "${stringResource(R.string.ai_concierge_book_cta)} • ${message.recommendedService.label}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MilaChampagneGold
                        )
                    }
                }
            }
        }
    }
}

private val BOLD_SEGMENT_REGEX = Regex("\\*\\*([^*]+)\\*\\*")
private val BULLET_PREFIX_REGEX = Regex("^[-*]\\s+")

private fun buildFormattedConciergeText(raw: String): AnnotatedString = buildAnnotatedString {
    val lines = raw.replace("\r\n", "\n").split("\n")
    lines.forEachIndexed { lineIdx, rawLine ->
        val normalized = BULLET_PREFIX_REGEX.replaceFirst(rawLine.trimStart(), "• ")
        var cursor = 0
        for (match in BOLD_SEGMENT_REGEX.findAll(normalized)) {
            if (match.range.first > cursor) {
                append(normalized.substring(cursor, match.range.first))
            }
            withStyle(SpanStyle(fontWeight = FontWeight.SemiBold, color = MilaChampagneGold)) {
                append(match.groupValues[1])
            }
            cursor = match.range.last + 1
        }
        if (cursor < normalized.length) {
            append(normalized.substring(cursor))
        }
        if (lineIdx < lines.lastIndex) {
            append("\n")
        }
    }
}
