# Gabriel's job hunt

A private, password-locked page that tracks Gabriel's job search: the jobs found, how to apply, and where each one stands.
The page is encrypted with StatiCrypt (AES-256, key made from the password with PBKDF2), the same way as the Home Hunt Map,
so this repo only holds scrambled data. Search engines are told not to index it (`robots.txt`).

The Google Sheet "Job Tracker" is the master copy. This page is a locked snapshot of it, rebuilt after each daily search.

## Updating

```
JH_PASSWORD=<password> tools/deploy.sh <unlocked index.html> "<sheet date>"
```

Keep the salt in `.staticrypt.json` as it is: changing it logs everyone out.
