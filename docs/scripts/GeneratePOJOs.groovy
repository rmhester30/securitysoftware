// IntelliJ Database Tools → Schema → Generate POJOs
// Copy this file to your IDE scripts directory and adjust OUT_DIR and PACKAGE_NAME.
//
// Fixes common inspection errors by providing explicit imports and simple, typed helpers.

import com.intellij.database.model.DasTable
import com.intellij.database.model.DasColumn
import com.intellij.database.model.ObjectKind
import com.intellij.database.util.DasUtil

import java.io.File
import java.time.LocalDateTime

// ===== Configuration =====
final File OUT_DIR = new File(System.getProperty('user.home'), 'db-pojos')
final String PACKAGE_NAME = 'com.example.model'

// Create output directory if needed
if (!OUT_DIR.exists()) {
  OUT_DIR.mkdirs()
}

// ===== Entry point =====
// SELECTION is provided by IntelliJ Database Tools script context.
Collection<DasTable> tables = SELECTION
  .findAll { it != null && it instanceof DasTable }
  .collect { (DasTable) it }

if (tables.isEmpty()) {
  println 'No tables selected. Select one or more tables in the Database tool window and run the script again.'
  return
}

println "Generating POJOs into ${OUT_DIR.absolutePath}"

// Process each selected table
for (DasTable table : tables) {
  generatePojoFor(table)
}

// ===== Helpers =====
void generatePojoFor(DasTable table) {
  String className = toCamel(table.getName(), true)
  List<Map<String, String>> fields = collectFields(table)
  File file = new File(OUT_DIR, "${className}.java")
  file.withWriter('UTF-8') { w ->
    w.println "package ${PACKAGE_NAME};\n"
    w.println "/**"
    w.println " * Auto-generated from table: ${table.getName()}"
    w.println " * Generated at: ${LocalDateTime.now()}"
    w.println " */"
    w.println "public class ${className} {"

    // fields
    for (Map<String, String> f : fields) {
      w.println "  private ${f.type} ${f.name};"
    }
    w.println()

    // getters/setters
    for (Map<String, String> f : fields) {
      String cap = f.name.substring(0,1).toUpperCase() + f.name.substring(1)
      w.println "  public ${f.type} get${cap}() { return ${f.name}; }"
      w.println "  public void set${cap}(${f.type} ${f.name}) { this.${f.name} = ${f.name}; }"
      w.println()
    }

    w.println "}"
  }
  println "  ✔ ${file.name}"
}

List<Map<String, String>> collectFields(DasTable table) {
  List<Map<String, String>> res = []
  for (DasColumn c : DasUtil.getColumns(table)) {
    String name = toCamel(c.getName(), false)
    String spec = c.getDataType() != null ? c.getDataType().getSpecification() : null
    String type = mapType(spec)
    res.add([name: name, type: type])
  }
  return res
}

String toCamel(String s, boolean capitalizeFirst) {
  if (s == null) return ''
  def parts = s.split(/[ _-]+/).collect { it.toLowerCase() }
  if (parts.isEmpty()) return ''
  String head = parts.remove(0)
  String base = capitalizeFirst ? (head.capitalize()) : head
  return base + parts.collect { it.capitalize() }.join('')
}

String mapType(String spec) {
  if (spec == null) return 'String'
  String t = spec.toLowerCase()
  // Very simple mapping. Adjust for your DB if needed.
  if (t.contains('int')) return 'Integer'
  if (t.contains('bigint')) return 'Long'
  if (t.contains('bool')) return 'Boolean'
  if (t.contains('char') || t.contains('text') || t.contains('clob')) return 'String'
  if (t.contains('date') || t.contains('time')) return 'java.time.LocalDateTime'
  if (t.contains('decimal') || t.contains('number') || t.contains('numeric')) return 'java.math.BigDecimal'
  if (t.contains('double') || t.contains('float') || t.contains('real')) return 'Double'
  if (t.contains('binary') || t.contains('blob')) return 'byte[]'
  return 'String'
}
