import { useState } from 'react';

const COVER_URLS_BY_ISBN = {
  9781838987381: 'https://covers.openlibrary.org/b/id/8508790-L.jpg',
};

const normalizeIsbn = (isbn) => String(isbn || '').replace(/[^0-9X]/gi, '');

export default function BookCover({ book = {}, size = 'md', flat = false, style }) {
  const dimensions = size === 'sm'
    ? { width: 52, height: 72 }
    : size === 'lg'
      ? { width: 240, height: 360 }
      : { width: 120, height: 180 };
  const isbn = normalizeIsbn(book.isbn);
  const imageSources = [...new Set([
    book.coverImageUrl,
    book.coverUrl,
    book.imageUrl,
    COVER_URLS_BY_ISBN[isbn],
    isbn && `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`,
  ].filter((source) => typeof source === 'string' && source.trim()))];
  const sourceKey = imageSources.join('|');
  const [failedCoverState, setFailedCoverState] = useState({ sourceKey: '', sources: [] });
  const failedSources = failedCoverState.sourceKey === sourceKey ? failedCoverState.sources : [];

  const imageSrc = imageSources.find((source) => !failedSources.includes(source));

  return (
    <div className={`book-3d book-${size}${flat ? ' book-flat' : ''}`} style={{ ...dimensions, ...style }}>
      <div
        className="book"
        style={{ width: '100%', height: '100%', backgroundColor: book.color || '#dce8c8', color: book.ink || '#20362b' }}
      >
        {imageSrc ? (
          <img
            key={imageSrc}
            src={imageSrc}
            alt={`Bìa sách ${book.title || ''}`}
            loading="lazy"
            onError={() => setFailedCoverState((current) => {
              const sources = current.sourceKey === sourceKey ? current.sources : [];
              return { sourceKey, sources: [...sources, imageSrc] };
            })}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <>
            <span className="book-title">{book.title}</span>
            {size !== 'sm' && book.author && <span className="book-author">{book.author}</span>}
          </>
        )}
      </div>
    </div>
  );
}
