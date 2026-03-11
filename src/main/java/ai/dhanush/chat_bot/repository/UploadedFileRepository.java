package ai.dhanush.chat_bot.repository;

import ai.dhanush.chat_bot.entity.UploadedFile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UploadedFileRepository extends JpaRepository<UploadedFile, String> {

    void deleteByDocId(String docId);
}
