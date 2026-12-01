package edu.demo.board;

import java.util.List;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@SpringBootApplication
public class BoardApplication {
    public static void main(String[] args) {
        SpringApplication.run(BoardApplication.class, args);
    }
}

@RestController
@RequestMapping("/api/posts")
class PostController {
    private final JdbcClient db;

    PostController(JdbcClient db) {
        this.db = db;
    }

    record Post(long id, String title, String body) {}
    record PostInput(String title, String body) {}

    @GetMapping
    List<Post> list() {
        return db.sql("SELECT id, title, body FROM posts ORDER BY id DESC")
                .query((row, index) -> new Post(row.getLong("id"), row.getString("title"), row.getString("body")))
                .list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    void create(@RequestBody PostInput post) {
        validate(post);
        db.sql("INSERT INTO posts (title, body) VALUES (:title, :body)")
                .param("title", post.title().strip()).param("body", post.body()).update();
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void update(@PathVariable long id, @RequestBody PostInput post) {
        validate(post);
        requireFound(db.sql("UPDATE posts SET title = :title, body = :body WHERE id = :id")
                .param("title", post.title().strip()).param("body", post.body()).param("id", id).update());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id) {
        requireFound(db.sql("DELETE FROM posts WHERE id = :id").param("id", id).update());
    }

    private static void validate(PostInput post) {
        if (post.title() == null || post.title().isBlank() || post.title().strip().length() > 120
                || post.body() == null || post.body().isBlank() || post.body().length() > 10000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid post");
        }
    }

    private static void requireFound(int updatedRows) {
        if (updatedRows == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found");
        }
    }
}