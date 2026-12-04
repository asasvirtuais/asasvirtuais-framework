# Security

## Reporting a vulnerability

Please don't open a public issue for security problems. Email **icaro@asasvirtuais.dev** with a description and steps
to reproduce. We reply within a few business days and credit reporters who want to be credited.

## The security model

asasvirtuais apps route every database read and write through the Asas Virtuais Interface, and each table's authorization lives
in its own middleware. Tables that aren't listed are refused by default, and users can only send the fields in a
table's writable schema. Server actions outside the interface carry their own authorization. See
[Table middleware and security](https://asasvirtuais.com/docs/middleware).
