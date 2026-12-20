# AI project and repair challenges

Open **Create project** and select **Generate with AI** at the top to open the generation modal. Choose Solo project, Group project, or Repository repair challenge. The generator uses the brief, skills or stack, and experience level to propose a problem statement, overview, first milestone, and up to five starter tasks. After successful generation, the modal closes and fills the editable project form, which is also available for manual entry. Group drafts include at least two tasks teammates can claim independently. Solo drafts start private, and the creator can change visibility before saving.

Repair drafts can use an existing linked repository and the creator's description of the broken feature. Supply known files, reproduction steps and expected behavior in the prompt. The model uses the supplied context. It does not inspect repository contents as part of this draft request.

Without a linked repository, repair mode uses the original saved-filter exercise. Its project brief links to two downloadable files. Run `node --test acceptance.mjs` in their folder. The tests for restoring an open or closed filter start red and should pass after the repair. Other tests cover missing, invalid, and unavailable storage.

Creators can edit or remove generated tasks and their acceptance tests before publishing. The existing build creation endpoint saves the reviewed tasks in the same unit of work as the project. Teammates can claim tasks using the existing workspace flow. The schema is unchanged.
