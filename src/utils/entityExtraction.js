import nlp from 'compromise'
/**
 * Extract dates - supports multiple formats
 */

export function extractDates(text) {
  const dates = new Set()

  // Pattern 1: DD/MM/YYYY or DD-MM-YYYY
  const p1 = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/g
  let m
  while ((m = p1.exec(text)) !== null) dates.add(m[0])

  // Pattern 2: DD.MM.YYYY
  const p2 = /\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g
  while ((m = p2.exec(text)) !== null) dates.add(m[0])

  // Pattern 3: DD Month YYYY (e.g. 12 January 2024 or 3 Jan 2024)
  const months = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec'
  const p3 = new RegExp(`\\b(\\d{1,2})\\s+(${months})\\s+(\\d{4})\\b`, 'gi')
  while ((m = p3.exec(text)) !== null) dates.add(m[0])

  // Pattern 4: Month DD, YYYY or Month DD YYYY
  const p4 = new RegExp(`\\b(${months})\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`, 'gi')
  while ((m = p4.exec(text)) !== null) dates.add(m[0])

  // Pattern 5: YYYY-MM-DD (ISO format)
  const p5 = /\b(\d{4})\-(\d{1,2})\-(\d{1,2})\b/g
  while ((m = p5.exec(text)) !== null) dates.add(m[0])

  // Pattern 6: YYYY/MM/DD
  const p6 = /\b(\d{4})[\/](\d{1,2})[\/](\d{1,2})\b/g
  while ((m = p6.exec(text)) !== null) dates.add(m[0])

  // Pattern 7: Month YYYY (e.g. January 2024)
  const p7 = new RegExp(`\\b(${months})\\s+(\\d{4})\\b`, 'gi')
  while ((m = p7.exec(text)) !== null) dates.add(m[0])

  // Pattern 8: MM/YYYY or MM-YYYY
  const p8 = /\b(\d{1,2})[\/\-](\d{4})\b/g
  while ((m = p8.exec(text)) !== null) {
    if (!/\d\.\d/.test(m[0])) dates.add(m[0])
  }

  // Pattern 9: DD-Month-YYYY (e.g. 12-January-2024)
  const p9 = new RegExp(`\\b(\\d{1,2})[\\-](${months})[\\-](\\d{4})\\b`, 'gi')
  while ((m = p9.exec(text)) !== null) dates.add(m[0])

  // Pattern 10: Month-YYYY (e.g. January-2024)
  const p10 = new RegExp(`\\b(${months})[\\-\\.](\\d{4})\\b`, 'gi')
  while ((m = p10.exec(text)) !== null) dates.add(m[0])

  // Pattern 11: Month, YYYY (e.g. June, 2026 or January,2024)
  const p11 = new RegExp(`\\b(${months}),?\\s*(\\d{4})\\b`, 'gi')
  while ((m = p11.exec(text)) !== null) {
    const dateStr = m[0].replace(/\s+/g, ' ').trim()
    if (/^[A-Za-z]+,?\s*\d{4}$/.test(dateStr)) {
      dates.add(dateStr)
    }
  }

  return Array.from(dates)
}

/**
 * Extract person names using NLP (compromise.js) with optimizations for academic papers
 * Key improvements:
 * 1. Pre-process text to improve NLP accuracy
 * 2. Post-filter to remove false positives
 * 3. Add regex fallback for missed academic formats
 */
export function extractNames(text) {
  try {
    const normalizedText = text
      .replace(/\[\d+\]/g, ' ')
      .replace(/\(\d{4}[a-z]?\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    const doc = nlp(normalizedText)
    const peopleFromNLP = [
      ...doc.people().out('array'),
      ...doc.match('#Person+').out('array')
    ].map(name => name.trim()).filter(Boolean)

    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'by',
      'from', 'with', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
      'said', 'says', 'have', 'has', 'had', 'do', 'does', 'will', 'would', 'should',
      'could', 'may', 'might', 'can', 'must', 'about', 'also', 'but', 'however',
      'this', 'that', 'these', 'those', 'which', 'what', 'who', 'whom', 'where', 'when',
      'not', 'no', 'more', 'most', 'some', 'all', 'each', 'every', 'both', 'either',
      'neither', 'than', 'so', 'such', 'because', 'while', 'during', 'after', 'before',
      'abstract', 'introduction', 'conclusion', 'references', 'results', 'methods', 'author', 'authors'
    ])

    const nonNamePatterns = [
      /^(Res|Vol|Fig|No|Art|Sec|Ch|Ed|Rev|Proc|Trans|J|pp|vs|et|al\.?|Inc|Ltd|Corp|Co\.?)/i,
      /^(Beck|Wechsler|Minnesota|California|Hamilton|Bayley|MMSE|SPSS|DSM|ICD)/i,
      /^\d{4}$/, // Ends with year
      /^[A-Z]{3,}$/, // All caps (3+ letters)
      /^(University|College|Institute|Center|Hospital|School|Department|Press)/i,
      /^(American|National|International|British|German|French|Chinese|IEEE|ACM)/i,
    ]

    const isValidName = (name) => {
      const cleaned = name.trim().replace(/\s+/g, ' ')
      const words = cleaned.split(' ').filter(w => w.length > 0)

      if (words.length < 2) return false
      if (words.some(w => stopWords.has(w.toLowerCase()))) return false
      if (nonNamePatterns.some(pattern => pattern.test(cleaned))) return false
      if (!/^[A-Z]/.test(cleaned)) return false

      // More lenient word validation - allow 2+ character words
      const validWord = (word) => {
        return (word.length >= 2 && /^[A-Z][a-z-']*$/.test(word)) || /^[A-Z]\.$/.test(word)
      }

      return words.every(validWord)
    }

    const filtered = Array.from(new Set(peopleFromNLP)).filter(isValidName)

    // Comprehensive regex patterns for name detection
    const regexNames = new Set()

    // Pattern 1: FirstName LastName (standard format, 2+ words)
    const p1 = /\b([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*)\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*(?:\s+[A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*)*)\b/g
    let match
    while ((match = p1.exec(normalizedText)) !== null) {
      const candidate = match[0]
      if (isValidName(candidate)) {
        regexNames.add(candidate)
      }
    }

    // Pattern 2: LastName, FirstName (bibliography format)
    const p2 = /\b([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*),\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)?)\b/g
    while ((match = p2.exec(normalizedText)) !== null) {
      const lastName = match[1]
      const firstName = match[2]
      const fullName = `${firstName} ${lastName}`
      if (isValidName(fullName)) {
        regexNames.add(fullName)
      }
    }

    // Pattern 3: LastName, FirstName MiddleInitial (bibliography with initial)
    const p3 = /\b([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*),\s+([A-Z][a-z]+)\s+([A-Z])\.\b/g
    while ((match = p3.exec(normalizedText)) !== null) {
      const lastName = match[1]
      const firstName = match[2]
      const fullName = `${firstName} ${lastName}`
      if (isValidName(fullName)) {
        regexNames.add(fullName)
      }
    }

    // Pattern 4: LastName, FirstName, MiddleName
    const p4 = /\b([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*),\s+([A-Z][a-z]+),\s+([A-Z][a-z]+)\b/g
    while ((match = p4.exec(normalizedText)) !== null) {
      const lastName = match[1]
      const firstName = match[2]
      const fullName = `${firstName} ${lastName}`
      if (isValidName(fullName)) {
        regexNames.add(fullName)
      }
    }

    // Pattern 5: Initial. LastName (e.g., J. Smith)
    const p5 = /\b([A-Z])\.?\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*)\b/g
    while ((match = p5.exec(normalizedText)) !== null) {
      const initial = match[1]
      const lastName = match[2]
      const fullName = `${initial}. ${lastName}`
      if (isValidName(fullName)) {
        regexNames.add(fullName)
      }
    }

    // Pattern 6: Name in parentheses or after specific keywords (like "by")
    const p6 = /\b(?:by|author|from)\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*(?:\s+[A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*)+)\b/gi
    while ((match = p6.exec(normalizedText)) !== null) {
      const candidate = match[1]
      if (isValidName(candidate)) {
        regexNames.add(candidate)
      }
    }

    // Pattern 7: Names with special characters (O'Brien, von Name, etc.)
    const p7 = /\b([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)+)\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)+)\b/g
    while ((match = p7.exec(normalizedText)) !== null) {
      const candidate = match[0]
      if (isValidName(candidate)) {
        regexNames.add(candidate)
      }
    }

    // Pattern 8: Names after dashes in references (e.g., "References\n- John Smith")
    const p8 = /[\-–—]\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*(?:\s+[A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*)+)\b/g
    while ((match = p8.exec(normalizedText)) !== null) {
      const candidate = match[1]
      if (isValidName(candidate)) {
        regexNames.add(candidate)
      }
    }

    const combined = Array.from(new Set([...filtered, ...regexNames]))
      .filter(isValidName)

    const unique = []
    const seen = new Set()
    for (const name of combined) {
      const lower = name.toLowerCase()
      if (!seen.has(lower)) {
        unique.push(name)
        seen.add(lower)
      }
    }

    const result = unique.slice(0, 500)
    console.log(`Extracted ${result.length} person names (${filtered.length} from NLP + ${regexNames.size} from regex patterns)`)

    return result
  } catch (error) {
    console.error('Error extracting names with NLP:', error)
    return []
  }
}

/**
 * Main extraction function
 */
export function extractEntities(text) {
  const cleanText = text.replace(/\s+/g, ' ').trim()
  return {
    dates: extractDates(cleanText),
    names: extractNames(cleanText)
  }
}