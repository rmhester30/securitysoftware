IntelliJ Database Tools: Generate POJOs Groovy Script

This project doesn’t include IntelliJ’s Database Tools scripts, but many developers use a custom Groovy script (Generate POJOs.groovy) under the Database Tools and SQL → Schema → Generate POJOs action. If you’re seeing errors like:

- Cannot resolve symbol 'util'
- Cannot resolve symbol 'DasUtil'
- Cannot resolve symbol 'DasTable'
- Cannot resolve symbol 'File'
- A method may be static
- An assignment is not used
- Cannot infer argument types

those typically come from a missing import set or from writing the script in a context where IntelliJ inspections don’t know the Database Tools classes.

Use the template script below. It includes the correct imports for the IntelliJ Database Tools environment and avoids common Groovy pitfalls that cause the inspections above.

Where to place the script
- macOS: ~/Library/Application Support/JetBrains/IntelliJIdea<version>/extensions/com.intellij.database/schema/Generate POJOs.groovy
- Windows: %APPDATA%\JetBrains\IntelliJIdea<version>\extensions\com.intellij.database\schema\Generate POJOs.groovy
- Linux: ~/.local/share/JetBrains/IntelliJIdea<version>/extensions/com.intellij.database/schema/Generate POJOs.groovy

Note: Replace <version> with your IDE’s version (e.g., 2025.1).

How to use
1) Open Database tool window → select one or more tables → right‑click → Generate POJOs (or run from the Scripts panel).
2) Configure OUT_DIR and PACKAGE_NAME at the top of the script (or pass them via environment/quick edit if you adapted it).
3) Run. The script writes Java POJOs to the output folder.

Template script location in this repository
- docs/scripts/GeneratePOJOs.groovy (copy it to your IDE path above and adjust OUT_DIR and PACKAGE_NAME)

Troubleshooting
- If IntelliJ still shows "Cannot resolve symbol" in the editor gutter, run the script anyway from the Database Tools context; at runtime, the classes resolve correctly. The inspection can be noisy because the editor isn’t always aware of the Database Tools classpath. The imports here are correct for the runtime.
- Ensure you’ve imported: com.intellij.database.model.* and com.intellij.database.util.DasUtil, and java.io.File.
- If OUT_DIR doesn’t exist or you get a permission error, pick a writable directory.
- If type mapping isn’t what you need, edit mapType in the script.

Credits
- Based on JetBrains’ sample scripts and adapted for safer defaults and modern Java types.
