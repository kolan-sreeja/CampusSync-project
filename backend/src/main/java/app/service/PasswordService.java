package app.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import org.springframework.stereotype.Service;

@Service
public class PasswordService {

    private static final String SHA_256_PREFIX = "sha256$";
    private static final char[] HEX = "0123456789abcdef".toCharArray();

    public boolean verify(String rawPassword, String storedPasswordHash) {
        if (rawPassword == null || storedPasswordHash == null) {
            return false;
        }

        if (!storedPasswordHash.startsWith(SHA_256_PREFIX)) {
            return false;
        }

        String expectedHash = storedPasswordHash.substring(SHA_256_PREFIX.length());
        String actualHash = sha256Hex(rawPassword);
        return MessageDigest.isEqual(
                expectedHash.getBytes(StandardCharsets.UTF_8),
                actualHash.getBytes(StandardCharsets.UTF_8)
        );
    }

    public String encode(String rawPassword) {
        return SHA_256_PREFIX + sha256Hex(rawPassword);
    }

    private String sha256Hex(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            char[] chars = new char[digest.length * 2];
            for (int i = 0; i < digest.length; i++) {
                int unsignedByte = digest[i] & 0xff;
                chars[i * 2] = HEX[unsignedByte >>> 4];
                chars[i * 2 + 1] = HEX[unsignedByte & 0x0f];
            }
            return new String(chars);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }
}
