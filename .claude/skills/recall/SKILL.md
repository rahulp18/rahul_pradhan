---
name: recall
description: Search all tiers of the project memory (working, semantic, procedural, episodic, and the archive) for a topic and restore relevant archived memories. Use when the owner asks "what did we decide about…", "do you remember…", or before re-deciding something that may already be settled.
argument-hint: <topic>
---

Recall from project memory: $ARGUMENTS

1. Grep `.claude/memory/` recursively (case-insensitive) for the topic and 2–3 close synonyms. Include `archive/` and `episodic/`.
2. Rank hits: higher `imp` first, then the most recent `last`, then higher `seen`.
3. Answer the owner briefly with the relevant memories (quote the fact and its Why), and say which tier each came from.
4. **Reinforce what you used** (remembering strengthens memory): for each memory that answered the question, set `seen+1` and `last:<current phase>` in place.
5. If a hit came from `archive/` and is relevant again, move it back to its original tier (as noted in its `archived … from <tier>` suffix), with the suffix removed and `seen+1`.
6. Memories describe the past. If a memory names a file, function, or flag, check that it still exists before relying on it, and say so if it doesn't.
7. If nothing is found, say so plainly. Don't invent a memory.
