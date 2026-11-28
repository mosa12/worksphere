# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: conflict.spec.ts >> capstone: two users editing the same task triggers a 409 conflict banner
- Location: e2e\conflict.spec.ts:31:1

# Error details

```
AggregateError: apiRequestContext.post: connect ECONNREFUSED ::1:4000
connect ECONNREFUSED 127.0.0.1:4000
Call log:
  - → POST http://localhost:4000/api/v1/auth/register
    - user-agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36
    - accept: */*
    - accept-encoding: gzip,deflate,br
    - content-type: application/json
    - content-length: 99

```