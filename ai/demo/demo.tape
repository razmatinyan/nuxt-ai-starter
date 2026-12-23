# Records the README demo: `npm create nuxt-ai-starter` through the three wizard steps.
# Rendered by .github/workflows/demo.yml (run it from the Actions tab); needs vhs, ttyd and ffmpeg locally.
Output ai/demo/demo.gif

Set Shell bash
Set FontSize 18
Set Width 1280
Set Height 760
Set Padding 28
Set Theme "Catppuccin Mocha"
Set TypingSpeed 45ms
Set Framerate 24

Hide
Type "cd $(mktemp -d) && clear"
Enter
Show

Type "npm create nuxt-ai-starter@latest my-app"
Sleep 400ms
Enter

# Step 1: project
Wait+Screen@3m /Package manager/
Sleep 1.2s
Enter
Wait+Screen /Starting point/
Sleep 1.2s
Enter
Wait+Screen /◆ UI/
Sleep 900ms
Enter
Wait+Screen /Authentication/
Sleep 900ms
Enter
Wait+Screen /Database/
Sleep 900ms
Enter

# Step 2: features, add GSAP and Lenis
Wait+Screen /space toggle/
Sleep 1s
Down@120ms 14
Sleep 400ms
Space
Sleep 300ms
Down
Sleep 300ms
Space
Sleep 1s
Enter

# Step 3: AI agents and editors
Wait+Screen /AI tools and agent rules/
Sleep 1.5s
Enter
Wait+Screen /Code comments/
Sleep 1s
Enter

# The install takes a while; skip to the end
Sleep 1.5s
Hide
Wait+Screen@10m /Change agent rules later/
Show
Sleep 6s
