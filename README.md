# Clawd crew

A panel for Claude Code that shows a job as a queue of pieces, each done by one of six animated Clawd characters: Planner, Detective, Artist, Developer, Tester and Writer. It shows which piece is running, time against the estimate, and the share of your 5-hour usage limit the job used.

แผงสำหรับ Claude Code แสดงงานเป็นคิวทีละชิ้น แต่ละชิ้นมีตัวละคร Clawd ประจำบทบาท บอกเวลาที่ใช้เทียบกับที่ประมาณไว้ และงานนี้ใช้โควตารอบ 5 ชั่วโมงไปประมาณกี่ %

## Install / ติดตั้ง

In a terminal Claude Code session, type:

```
/plugin install clawd-crew --marketplace Tachsakorn/clawd-crew
```

Answer `y` to add the marketplace, then pick the user scope.

From a shell:

```
claude plugin install clawd-crew --marketplace Tachsakorn/clawd-crew
```

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `Tachsakorn/clawd-crew`, then **Add plugin**.

Start a new chat afterwards. The panel opens by itself when you give Claude a job with two or more steps.

## Use / ใช้งาน

- `/clawd` shows or hides the panel.
- `/clawd off` turns it off completely (Claude no longer sees the tool, so it costs nothing). `/clawd on` turns it back on.

## Cost

About 500 tokens per chat for the tool description, plus a few short reports per job (at most pieces × 2 + 4). The usage share is an estimate, shown with `≈`.

## Remove

```
claude plugin uninstall clawd-crew@clawd-crew
```
