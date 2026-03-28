package ai.dhanush.chat_bot.tools;

import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

@Slf4j
public class GoogleCalendarTool {

    private static final String CALENDAR_API_URL =
            "https://www.googleapis.com/calendar/v3/calendars/primary/events";
    private static final DateTimeFormatter RFC3339 =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final String googleAccessToken;

    public GoogleCalendarTool(String googleAccessToken) {
        this.googleAccessToken = googleAccessToken;
    }

    @Tool(description = """
            Create a Google Calendar event / alarm for the user.
            Use this whenever the user asks to set an alarm, reminder, or meeting.
            IMPORTANT: The startDateTime parameter MUST be an absolute date and time in the
            exact format 'yyyy-MM-dd HH:mm' (e.g. '2026-03-15 10:00').
            NEVER pass relative terms like 'tomorrow', 'today', 'next week' etc.
            If the user uses a relative term, call getCurrentTime() first to get today's date,
            compute the correct absolute date yourself, then call this function.
            """)
    public String createCalendarEvent(
            @ToolParam(description = "Title / summary of the event or alarm") String title,
            @ToolParam(description = "MUST be an absolute date-time in format 'yyyy-MM-dd HH:mm' (24h, IST). Example: '2026-03-15 10:00'. Never pass relative words like tomorrow/today.") String startDateTime,
            @ToolParam(description = "Duration of the event in minutes (default 30)") int durationMinutes,
            @ToolParam(description = "Optional description or notes for the event") String description
    ) {

        log.info("Creating Google Calendar event: title='{}', start='{}', duration={} minutes",
                title, startDateTime, durationMinutes > 0 ? durationMinutes : 30);

        if (googleAccessToken == null || googleAccessToken.isBlank()) {
            return "I couldn't create the calendar event because Calendar access hasn't been granted. " +
                   "Please log out and log back in, making sure to approve the Calendar permission when prompted.";
        }

        // Guard against relative date terms the AI may incorrectly pass
        if (startDateTime == null || startDateTime.isBlank() ||
                startDateTime.toLowerCase().matches(".*(tomorrow|today|yesterday|next|last|monday|tuesday|wednesday|thursday|friday|saturday|sunday).*")) {
            return "ERROR: startDateTime contains a relative term ('" + startDateTime + "'). " +
                   "Please call getCurrentTime() first to get today's absolute date, " +
                   "compute the correct date, then call createCalendarEvent again with the date in format 'yyyy-MM-dd HH:mm'."; 
        }

        try {
            LocalDateTime start = LocalDateTime.parse(startDateTime,
                    DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
            LocalDateTime end = start.plusMinutes(durationMinutes > 0 ? durationMinutes : 30);

            ZonedDateTime zonedStart = start.atZone(IST);
            ZonedDateTime zonedEnd   = end.atZone(IST);

            String startRfc = RFC3339.format(zonedStart) + "+05:30";
            String endRfc   = RFC3339.format(zonedEnd)   + "+05:30";

            String safeDescription = description != null ? description.replace("\"", "'") : "";
            String safeTitle       = title != null ? title.replace("\"", "'") : "Alarm";

            String body = """
                    {
                      "summary": "%s",
                      "description": "%s",
                      "start": { "dateTime": "%s", "timeZone": "Asia/Kolkata" },
                      "end":   { "dateTime": "%s", "timeZone": "Asia/Kolkata" },
                      "reminders": {
                        "useDefault": false,
                        "overrides": [
                          { "method": "popup", "minutes": 0 }
                        ]
                      }
                    }
                    """.formatted(safeTitle, safeDescription, startRfc, endRfc);

            HttpClient client = HttpClient.newHttpClient();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(CALENDAR_API_URL))
                    .header("Authorization", "Bearer " + googleAccessToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200 || response.statusCode() == 201) {
                log.info("Google Calendar event created: {}", title);
                return "✅ Calendar event created successfully!\n" +
                       "• Title: " + safeTitle + "\n" +
                       "• Starts: " + startDateTime + " IST\n" +
                       "• Duration: " + (durationMinutes > 0 ? durationMinutes : 30) + " minutes\n" +
                       "• A popup reminder is set for the exact start time.";
            } else if (response.statusCode() == 401) {
                log.warn("Google Calendar 401 - token may be expired");
                return "I couldn't create the event — your Google Calendar access has expired. " +
                       "Please log out and log back in to refresh it.";
            } else if (response.statusCode() == 403) {
                log.warn("Google Calendar 403 - insufficient scopes or API disabled");
                return "I couldn't create the event because of a permission error (HTTP 403). " +
                       "This usually means you need to log out and log back in to approve the Calendar permission, " +
                       "or the Google Calendar API needs to be enabled in your Google Cloud project.";
            } else {
                log.error("Google Calendar API error {}: {}", response.statusCode(), response.body());
                return "I encountered an error creating the calendar event (HTTP " + response.statusCode() + "). " +
                       "Please try again or check that the Google Calendar API is enabled in your Google Cloud project.";
            }
        } catch (Exception e) {
            log.error("Failed to create Google Calendar event", e);
            return "An unexpected error occurred while creating the calendar event: " + e.getMessage();
        }
    }
}
