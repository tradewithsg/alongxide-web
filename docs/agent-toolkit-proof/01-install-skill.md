# Proof: installing the Agent Toolkit for AWS 'aws-amplify' skill

Date: 2026-12-13T03:27:38Z
Machine: Windows 11, Git Bash, Node v22.14.0, npm 11.1.0, AWS CLI aws-cli/2.38.5, Claude Code 2.1.345 (Claude Code)

```bash
# Sparse clone of the official toolkit repository, skill only
git clone --depth 1 --filter=blob:none --sparse https://github.com/aws/agent-toolkit-for-aws toolkit
cd toolkit && git sparse-checkout set skills/core-skills/aws-amplify rules
git rev-parse HEAD   # -> 3d2612997c6e4d2741f9d9c01f26d24590cbd8aa
# Installed into this project (the skill documents .claude/skills/ as a local install location)
cp -r toolkit/skills/core-skills/aws-amplify .claude/skills/aws-amplify
```

Skill: `.claude/skills/aws-amplify/SKILL.md` (metadata.version 3) with 98 reference files.
Source commit: https://github.com/aws/agent-toolkit-for-aws/commit/3d2612997c6e4d2741f9d9c01f26d24590cbd8aa
