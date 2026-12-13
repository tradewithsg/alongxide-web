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

## Second install route: the official `aws configure` wizard (user level)

Later in the same build session, running `aws configure` (AWS CLI 2.38.5) ended with the prompt

```text
Configure AWS skills and the AWS MCP server for your AI coding agent(s)? [y/n/never]:
```

Answering `y` ran the Agent Toolkit for AWS wizard (`aws configure agent-toolkit`). It detected
Claude Code and installed the toolkit's 25 core skills into `~/.claude/skills/`, including
`aws-amplify` (98 reference files, identical layout to the copy committed in this repo). Claude Code
picked them up live: the `aws-amplify`, `amazon-bedrock`, `aws-auth`, `aws-cdk` and other skills
appeared in the session's skill list mid-build. No MCP server was configured by the wizard on this
machine (`uv` is not installed), so the skills run as plain local skills.

```text
$ ls ~/.claude/skills | grep -E '^(aws-|amazon-|launch-with-aws|signing-in-to-aws|ocr-)' | wc -l
25
```

So the skill was in play twice over: the project copy under `.claude/skills/aws-amplify/` (committed,
read reference by reference while writing `amplify/`), and the user-level copy the AWS CLI installed.
