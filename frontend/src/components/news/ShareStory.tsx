import { useState } from 'react';
import { Share2, Copy } from 'lucide-react';

/* SOCIAL MEDIA SHARING */

export function ShareStory({
  title,
  imageUrl,
}: {
  title: string;
  imageUrl?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState('');

  const url = window.location.href;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  async function shareStory() {
    setSharing(true);
    setMessage('');

    try {
      if (imageUrl && navigator.share) {
        try {
          const response = await fetch(imageUrl);

          if (!response.ok) {
            throw new Error('Could not retrieve the article image');
          }

          const blob = await response.blob();

          const extension =
            blob.type.includes('png') ? 'png' :
            blob.type.includes('webp') ? 'webp' :
            blob.type.includes('gif') ? 'gif' : 'jpg';

          const file = new File(
            [blob],
            `glaj-news.${extension}`,
            { type: blob.type || 'image/jpeg' }
          );

          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title,
              text: title,
              url,
              files: [file],
            });

            return;
          }
        } catch (error) {
          if (
            error instanceof DOMException &&
            error.name === 'AbortError'
          ) {
            return;
          }
        }
      }

      if (navigator.share) {
        await navigator.share({
          title,
          text: title,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setMessage('Article link copied. You can now share it.');
      }
    } catch (error) {
      if (
        error instanceof DOMException &&
        error.name === 'AbortError'
      ) {
        return;
      }

      setMessage('Sharing was unavailable. Please use one of the social buttons.');
    } finally {
      setSharing(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setMessage('Article link copied successfully.');

      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setMessage('Unable to copy the link. Please copy the page URL manually.');
    }
  }

  return (
    <div className="social-share">
      <h3>Share this story</h3>

      <p>Share this news with your friends and followers.</p>

      <div className="share-buttons">
        <button
          type="button"
          className="share-native"
          onClick={shareStory}
          disabled={sharing}
        >
          <Share2 size={17} />
          {sharing ? 'Preparing...' : 'Share story & picture'}
        </button>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-facebook"
        >
          Facebook
        </a>

        <a
          href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-whatsapp"
        >
          WhatsApp
        </a>

        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-x"
        >
          X
        </a>

        <a
          href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-telegram"
        >
          Telegram
        </a>

        <button
          type="button"
          className="share-copy"
          onClick={copyLink}
        >
          <Copy size={16} />
          {copied ? 'Copied!' : 'Copy link'}
        </button>
      </div>

      {message && (
        <p className="share-message" role="status">
          {message}
        </p>
      )}

      <small>
        Picture attachment depends on browser and social app support.
      </small>
    </div>
  );
}
