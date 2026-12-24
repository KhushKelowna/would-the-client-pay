# The AI client's computer. It has Node.js, Python, git and Claude Code, and nothing from this repo.
FROM node:22-bookworm
RUN npm install -g @anthropic-ai/claude-code@2.1.357
ENV DISABLE_AUTOUPDATER=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1
USER node
