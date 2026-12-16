/**
 * Wastoo Image URL Utility
 * Centralized handling for normalizing and validating post/image URLs.
 * 
 * Supports:
 - HTTP to HTTPS conversion when needed
 - Cloudinary URL preservation
 - Unsplash fallback URLs
 - Missing/invalid URL handling
 - Local development behavior
 */

export interface ImageUrlResult {
  /** The normalized URL, or the original if no change needed */
  url: string;
  /** Whether the URL was modified */
  modified: boolean;
  /** Error message if the URL is invalid, or null */
  error: string | null;
}

/**
 * Normalizes an image URL by:
 * 1. Ensuring HTTPS when the URL starts with HTTP (for public URLs)
 * 2. Preserving HTTP for localhost and private LAN IPs (development)
 * 3. Handling Cloudinary URLs appropriately
 * 4. Providing a fallback for invalid/missing URLs
 * 5. Not modifying already-HTTPS URLs
 * 6. Preserving data URLs and relative paths
 */
export function normalizeImageUrl(
  url: string | undefined | null
): ImageUrlResult {
  // Handle null/undefined/empty values
  if (!url) {
    return {
      url: '',
      modified: false,
      error: 'Image URL is missing',
    };
  }

  // Trim whitespace
  const trimmedUrl = url.trim();

  // Handle empty string after trim
  if (trimmedUrl.length === 0) {
    return {
      url: '',
      modified: false,
      error: 'Image URL is empty',
    };
  }

  // If already HTTPS, no modification needed (preserve as-is)
  if (trimmedUrl.startsWith('https://')) {
    return {
      url: trimmedUrl,
      modified: false,
      error: null,
    };
  }

  // If it's a data URL or other non-http scheme, return as-is
  if (trimmedUrl.startsWith('data:') || trimmedUrl.startsWith('content:') || trimmedUrl.startsWith('geo:')) {
    return {
      url: trimmedUrl,
      modified: false,
      error: null,
    };
  }

  // If it starts with http://, decide based on URL type
  if (trimmedUrl.startsWith('http://')) {
    // Preserve HTTP for localhost and private LAN IPs (development)
    const isLocalhostOrPrivateIP = isLocalhostOrPrivateIPAddress(trimmedUrl);
    if (isLocalhostOrPrivateIP) {
      // Return HTTP as-is for local development
      return {
        url: trimmedUrl,
        modified: false,
        error: null,
      };
    }
    // Normalize public HTTP URLs to HTTPS
    const normalizedUrl = trimmedUrl.replace('http://', 'https://');
    return {
      url: normalizedUrl,
      modified: true,
      error: null,
    };
  }

  // For any other URL format, return as-is (could be a relative path, etc.)
  // But check if it looks like a valid domain URL
  if (trimmedUrl.match(/^www\./i) || trimmedUrl.match(/^[a-zA-Z]/)) {
    // Likely a valid URL, return as-is
    return {
      url: trimmedUrl,
      modified: false,
      error: null,
    };
  }

  // Return the trimmed URL as a fallback
  return {
    url: trimmedUrl,
    modified: false,
    error: null,
  };
}

/**
 * Checks if a URL hostname is localhost or a private IP address.
 * Used to preserve HTTP for local development environments.
 * @param url The URL string to check
 * @returns true if the URL hostname is localhost or private IP, false otherwise
 */
function isLocalhostOrPrivateIPAddress(url: string): boolean {
  try {
    // Extract the hostname from the URL
    // URL format: http://hostname/path or http://hostname
    const hostnameMatch = url.match(/^http:\/\/(.[^/]+)/i);
    if (!hostnameMatch) return false;
    const hostname = hostnameMatch[1];

    // Check for localhost
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return true;
    }

    // Check for private IP ranges (RFC 1918)
    // 10.0.0.0/8
    // 172.16.0.0/12 (172.16.0.0 - 172.31.255.255)
    // 192.168.0.0/16 (192.168.0.0 - 192.168.255.255)
    const ipRegex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const ipMatch = hostname.match(ipRegex);
    if (ipMatch) {
      const octets = ipMatch.slice(1).map(Number);
      // 10.x.x.x
      if (octets[0] === 10) return true;
      // 172.16-31.x.x
      if (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) return true;
      // 192.168.x.x
      if (octets[0] === 192 && octets[1] === 168) return true;
    }

    // Check for IPv6 unique local addresses (fc00::/7)
    const ipv6Regex = /^\[?([a-fA-F0-9:]+)\]?$/;
    const ipv6Match = hostname.match(ipv6Regex);
    if (ipv6Match) {
      const ipv6 = ipv6Match[1].toLowerCase();
      // fc00::/7 (unique local addresses)
      if (ipv6.startsWith('fc00/') || ipv6.startsWith('fd00/')) return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Gets a safe fallback URL for when no post image is available.
 * Uses Unsplash as the default fallback source.
 */
export function getFallbackImageUrl(): string {
  return 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&q=80';
}

/**
 * Checks if an image URL is from Cloudinary (the Wastoo backend image host).
 */
export function isCloudinaryUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes('cloudinary.com');
}

/**
 * Checks if an image URL is from Unsplash.
 */
export function isUnsplashUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes('unsplash.com');
}

/**
 * Extracts the public ID from a Cloudinary URL when possible.
 * Cloudinary URLs typically contain the public ID in the path.
 */
export function extractCloudinaryPublicId(url: string | null | undefined): string | null {
  if (!url) return null;
  
  // Cloudinary URL pattern: .../cloudinary/{publicId}/...
  const match = url.match(/\/upload\/[a-zA-Z0-9_\-.]+\/([a-zA-Z0-9_\-.]+)/);
  if (match && match[1]) {
    return match[1];
  }
  
  // Try alternative pattern
  const match2 = url.match(/\/([a-zA-Z0-9_\-.]+)\.\w+(?:[?#]|$)/);
  if (match2 && match2[1]) {
    return match2[1];
  }
  
  return null;
}

/**
 * Safely sets an image source for React Native, handling URL normalization.
 * Returns an object with the source and any error state.
 */
export function useSafeImageSource(
  url: string | undefined | null
): { source: { uri: string }; error: string | null } {
  const result = normalizeImageUrl(url);
  
  if (result.error) {
    return {
      source: { uri: getFallbackImageUrl() },
      error: result.error,
    };
  }
  
  // If the URL is empty, use fallback
  if (!result.url) {
    return {
      source: { uri: getFallbackImageUrl() },
      error: result.error,
    };
  }
  
  return {
    source: { uri: result.url },
    error: null,
  };
}