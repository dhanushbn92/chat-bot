package ai.dhanush.chat_bot.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "uploaded_files")
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UploadedFile {
    @Id
    private String docId;
    @Column(length = 1024)
    private String fileName;
    private LocalDateTime uploadedAt;
    /** "public" = accessible to all users, "private" = accessible to admins only */
    @Builder.Default
    @Column(nullable = true)
    private String visibility = "public";

    public String getVisibility() {
        return visibility == null ? "public" : visibility;
    }
}

