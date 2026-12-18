import { ensure } from './errors.mjs';

export async function revokeDocuments(q, current, admin, confirmed) {
  ensure(
    ['rejected', 'archived'].includes(current.status),
    422,
    'Archive or reject this request before deleting documents.',
  );
  ensure(confirmed === true, 422, 'Confirm that no rental deal is open.');
  // Include replaced versions. The audit, tombstones and retry queue commit together.
  const docs = await q(
    `SELECT f.id,f.private_key FROM moveon.files f JOIN moveon.upload_sessions s ON s.id=f.session_id
 WHERE s.listing_id=$1 AND f.kind='document' AND f.deleted_at IS NULL FOR UPDATE OF f`,
    current.id,
  );
  for (const doc of docs) {
    await q(
      `INSERT INTO moveon.admin_audit(listing_id,file_id,admin_id,action,no_open_deal_confirmed,detail)
 VALUES($1,$2,$3,'delete_documents',true,to_jsonb('Confirmed no rental deal is open'::text))`,
      current.id,
      doc.id,
      admin,
    );
    await q(
      'INSERT INTO moveon.pending_removals(file_id,storage_key) VALUES ($1,$2)',
      doc.id,
      doc.private_key,
    );
    await q('UPDATE moveon.files SET deleted_at=clock_timestamp(),private_key=NULL WHERE id=$1', doc.id);
  }
}

export async function finishRemovals(db, storage) {
  const { rows } = await db.query('SELECT file_id,storage_key FROM moveon.pending_removals');
  for (const row of rows) {
    await storage.removePrivate(row.storage_key);
    await db.query('DELETE FROM moveon.pending_removals WHERE file_id=$1', [row.file_id]);
  }
}

export async function cleanupAbandoned(db, storage) {
  return db.transaction(async (tx) => {
    const { rows } = await tx.query(`SELECT s.id FROM moveon.upload_sessions s
 WHERE s.listing_id IS NULL AND s.created_at<clock_timestamp()-interval '48 hours'
 AND s.expires_at<clock_timestamp() AND NOT EXISTS(SELECT FROM moveon.files f WHERE f.session_id=s.id)
 FOR UPDATE`);
    let slots = 0;
    for (const { id } of rows) {
      const removed = await tx.query('DELETE FROM moveon.upload_slots WHERE session_id=$1 RETURNING id', [
        id,
      ]);
      for (const slot of removed.rows) {
        // Unverified uploads have no storage_key. Also cover interrupted photo conversion.
        await storage.removePrivate(slot.id + '.raw');
        await storage.removePrivate(slot.id + '.jpg');
        slots++;
      }
      await tx.query('DELETE FROM moveon.upload_sessions WHERE id=$1 AND listing_id IS NULL', [id]);
    }
    return { sessions: rows.length, slots };
  });
}
