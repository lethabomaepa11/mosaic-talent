# AI business analyst

Owners of personal industry scenarios can ask the AI BA questions in Planning. It uses the persisted scenario brief and stakeholder facts plus up to eight recent successful conversation turns. Unknown stakeholder decisions are presented as questions or assumptions. Gemini is tried first, then Groq if a response is unavailable or invalid.

Questions, successful replies, provider identity, proposals and failed attempts are stored privately for the scenario owner. Failed questions can be retried, and repeating the same request identifier returns the saved result. Completed scenarios allow reading previous conversations.

Suggestions remain conversational until the participant opens a proposal in the planning form, reviews the draft, edits it and submits a new version. The saved planning revision records the source message. AI proposals cannot modify work items, project scope or performance ratings directly.

The additive migration creates the conversation table and adds an optional source message identifier to planning revisions. Existing planning submissions are preserved.
