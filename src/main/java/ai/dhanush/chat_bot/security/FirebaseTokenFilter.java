package ai.dhanush.chat_bot.security;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@Component
public class FirebaseTokenFilter extends OncePerRequestFilter {

    @Value("${app.admin.emails:dhanushbn92@gmail.com,manjukesh@anaadi.org,smrithi@anaadi.org,soorya@anaadi.org}")
    private String adminEmailsStream;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            try {
                FirebaseToken decodedToken = FirebaseAuth.getInstance().verifyIdToken(token);
                String email = decodedToken.getEmail();

                if (email != null) {
                    List<SimpleGrantedAuthority> authorities = getAuthoritiesForEmail(email);
                    UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                            email, null, authorities);
                    SecurityContextHolder.getContext().setAuthentication(auth);
                    logger.info("Successfully authenticated user: " + email + " with roles: " + authorities);
                }
            } catch (FirebaseAuthException e) {
                // Invalid token, but we allow it for public endpoints.
                // Request will fail later if hitting a protected endpoint.
                logger.warn("Invalid Firebase token received: " + e.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }

    private List<SimpleGrantedAuthority> getAuthoritiesForEmail(String email) {
        List<String> adminList = Arrays.asList(adminEmailsStream.split(","));
        if (adminList.contains(email)) {
            return List.of(new SimpleGrantedAuthority("ROLE_ADMIN"));
        }
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }
}
