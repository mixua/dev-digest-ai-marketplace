# Compatibility

- Claude Code >= 2.1.110 (plugin dependency resolution, namespaced skills).
- Skills only; no agents, hooks or scripts are shipped.
- Known limits: skills load by description match, so a stack skill activates only when the task names its stack or concern.
