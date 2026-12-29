# Security policy

## Supported versions

The latest published version of each package is supported: `@uxf8/learn.ui`, `@uxf8/learn.ui-react` and
`@uxf8/learn.expr`. Fixes are released as a new patch (or minor, while a package is `0.x`) version.

## Reporting a vulnerability

**Please do not open a public issue.** Use GitHub's private vulnerability reporting: on the repository, open the
**Security** tab, then **Report a vulnerability**. Describe what you found, the package and version, and how to
reproduce it. You will get an answer as soon as the maintainer can read it; this is a small project, so please allow a
few days.

A fix is prepared privately, released, and then published as a security advisory that credits you, if you want to be
named.

## What counts

The packages run in the browser of whoever uses an application built with them. Of particular interest: anything that lets
content from a formula, an attribute or an event run as script, bypasses an escape in the rendering of `lk-math` or
`lk-math-input`, or breaks the package's supply chain (a published file that does not match this
repository; every version published from here has a provenance statement on its npm page that links the commit and the
workflow run).
