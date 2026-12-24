## Summary

<!-- What changes and why -->

## Checklist

- [ ] `claude plugin validate . --strict` and `claude plugin validate plugins/<name> --strict` are green
- [ ] Changed plugins whose current version is already tagged: version bumped in `plugin.json` and `CHANGELOG.md` updated
- [ ] No secrets, absolute local paths or personal memory
- [ ] Cross-plugin references are namespaced (`plugin:skill`, `plugin:agent`)
- [ ] English only
- [ ] Markdown (agents, skills, prompts) reviewed as code
