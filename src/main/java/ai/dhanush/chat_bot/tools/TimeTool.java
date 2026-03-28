package ai.dhanush.chat_bot.tools;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class TimeTool {

    @Tool(description = "Get the current date and time in IST timezone. Returns the date and time in the format 'yyyy-MM-dd HH:mm:ss'.")
    public LocalDateTime getCurrentTime() {
        log.info("Tool calling: getCurrentTime() invoked.");
        ZoneId indiaZone = ZoneId.of(ZoneId.SHORT_IDS.get("IST"));
        ZonedDateTime indiaDateTime = ZonedDateTime.now(indiaZone);
        LocalDateTime ldt = indiaDateTime.toLocalDateTime();
        log.info("Current time in IST is: {}", ldt);
        return ldt;
    }

//    @Tool(description = "Set an alarm for a specific time. The time should be provided in the format 'yyyy-MM-dd HH:mm:ss'.")
//    public void setAlarm(@ToolParam(description = "The time should be provided in the format 'yyyy-MM-dd HH:mm:ss'.") String time) {
        // This is a placeholder implementation. In a real application, you would integrate with an alarm service or scheduler.
//        log.info("Alarm set for: {}", time);
//    }
}
