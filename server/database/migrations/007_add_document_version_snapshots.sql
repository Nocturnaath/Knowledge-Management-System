ALTER TABLE document_versions
  ADD COLUMN extracted_text LONGTEXT NULL,
  ADD COLUMN content_hash CHAR(64) NULL;
