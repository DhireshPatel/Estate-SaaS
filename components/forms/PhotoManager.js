'use client';

import { useState } from 'react';
import Icon from '@/components/shared/Icon';
import { Alert } from '@/components/shared/Feedback';
import { validateImage } from '@/lib/helpers/upload';
import { MAX_PHOTOS, IMAGE_TYPES } from '@/lib/helpers/constants';

// Each item: { key, preview, file?, path?, url?, isCover, progress?, error? }
export default function PhotoManager({ items, setItems, disabled }) {
  const [problems, setProblems] = useState([]);
  const coverKey = (items.find((i) => i.isCover) || items[0])?.key;

  function add(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = ''; // allow choosing the same file again
    const errors = [];
    const accepted = [];
    files.forEach((file) => {
      const problem = validateImage(file);
      if (problem) errors.push(problem);
      else if (items.length + accepted.length >= MAX_PHOTOS) errors.push(`${file.name}: limit of ${MAX_PHOTOS} photos reached.`);
      else accepted.push({ key: crypto.randomUUID(), file, preview: URL.createObjectURL(file), isCover: false });
    });
    setProblems(errors);
    setItems((current) => [...current, ...accepted]);
  }

  function move(index, step) {
    setItems((current) => {
      const next = [...current];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  }

  return (
    <div>
      <label className={disabled ? 'dropzone disabled' : 'dropzone'}>
        <Icon name="upload" size={28} />
        <strong>Add photos</strong>
        <span>Choose several from your gallery or computer. JPG, PNG or WebP, up to 15 MB each.</span>
        <input type="file" accept={IMAGE_TYPES.join(',')} multiple onChange={add} disabled={disabled} />
      </label>
      {problems.map((p) => <Alert key={p}>{p}</Alert>)}

      {items.length > 0 && (
        <ul className="photos">
          {items.map((item, i) => (
            <li key={item.key} className={item.key === coverKey ? 'cover' : ''}>
              <img src={item.preview} alt={`Photo ${i + 1}`} />
              {item.key === coverKey && <span className="cover-tag">Cover</span>}
              {item.progress != null && !item.path && !item.error && (
                <div className="progress"><i style={{ width: `${item.progress}%` }} /><b>{item.progress}%</b></div>
              )}
              {item.error && <p className="photo-error">{item.error}</p>}
              <div className="photo-actions">
                <button type="button" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label="Move earlier"><Icon name="left" /></button>
                <button type="button" disabled={disabled || item.key === coverKey} aria-label="Set as cover"
                  onClick={() => setItems((c) => c.map((x) => ({ ...x, isCover: x.key === item.key })))}><Icon name="star" /></button>
                <button type="button" disabled={disabled} aria-label="Remove photo"
                  onClick={() => setItems((c) => c.filter((x) => x.key !== item.key))}><Icon name="trash" /></button>
                <button type="button" disabled={disabled || i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move later"><Icon name="right" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && <p className="muted">Arrows reorder, the star sets the cover, the bin removes. Changes apply when you save.</p>}
    </div>
  );
}
