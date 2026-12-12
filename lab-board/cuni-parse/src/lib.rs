//! `cuni-parse` - a small harness that finds the top-level declaration in
//! four languages. It does not download tree-sitter grammars. The shapes it
//! knows are the ones the lab needs for a silent-error pass: function,
//! contract, and method.
//!
//! # Correctness contract
//!
//! These invariants are the public contract; tests pin them:
//!
//! - `language` must match exactly (lowercase): `python`, `typescript`,
//!   `solidity`, or `go`. Anything else returns `None` - the crate fails
//!   closed instead of guessing.
//! - On success, `Decl.language` and `Decl.kind` are `&'static str` values
//!   from that fixed set, never slices of the caller's input.
//! - `Decl.name` is non-empty and contains only ASCII alphanumerics and
//!   `_`; an empty name after the keyword returns `None`.
//! - Matching is a first-keyword substring scan. A keyword inside a comment
//!   or string still matches - by design; this is a discovery hint, not a
//!   parser, and must never gate authorization.
//! - The function is pure and deterministic: same input, same output, no
//!   I/O, no logging, no global state. Re-running after a caller-side
//!   failure is always safe (idempotent by construction).

/// One discovered declaration: which language it was read as, what kind of
/// declaration it is (`function` or `contract`), and its name.
#[derive(Debug, PartialEq, Eq)]
pub struct Decl {
    pub language: &'static str,
    pub kind: &'static str,
    pub name: String,
}

/// Find the first top-level declaration in `source` read as `language`.
///
/// Parameters: `language` is one of `python`, `typescript`, `solidity`,
/// `go` (exact, lowercase); `source` is the snippet to scan. Returns
/// `Some(Decl)` on the first keyword match with a non-empty name, and
/// `None` for unsupported languages, missing keywords, or empty names.
///
/// # Example
///
/// ```
/// use cuni_parse::parse_decl;
///
/// let d = parse_decl("go", "func Spend() {}").unwrap();
/// assert_eq!(d.name, "Spend");
/// assert!(parse_decl("rust", "fn spend() {}").is_none());
/// ```
pub fn parse_decl(language: &str, source: &str) -> Option<Decl> {
    let (kind, name) = match language {
        "python" => after_keyword(source, "def ", "function")?,
        "typescript" => after_keyword(source, "function ", "function")?,
        "solidity" => after_keyword(source, "contract ", "contract")?,
        "go" => after_keyword(source, "func ", "function")?,
        _ => return None,
    };
    Some(Decl {
        language: match language {
            "python" => "python",
            "typescript" => "typescript",
            "solidity" => "solidity",
            "go" => "go",
            _ => "unknown",
        },
        kind,
        name,
    })
}

fn after_keyword<'a>(source: &'a str, keyword: &str, kind: &'static str) -> Option<(&'static str, String)> {
    let start = source.find(keyword)? + keyword.len();
    let rest = &source[start..];
    let name: String = rest
        .chars()
        .take_while(|ch| ch.is_ascii_alphanumeric() || *ch == '_')
        .collect();
    if name.is_empty() {
        return None;
    }
    Some((kind, name))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn four_languages() {
        assert_eq!(parse_decl("python", "def spend():\n  pass").unwrap().name, "spend");
        assert_eq!(parse_decl("typescript", "function spend() {}").unwrap().name, "spend");
        assert_eq!(parse_decl("solidity", "contract Spend {}").unwrap().kind, "contract");
        assert_eq!(parse_decl("go", "func Spend() {}").unwrap().name, "Spend");
    }

    #[test]
    fn unsupported_and_empty_fail_closed() {
        // Contract: unknown languages and empty names are None, never a guess.
        assert!(parse_decl("rust", "fn spend() {}").is_none());
        assert!(parse_decl("Python", "def spend(): pass").is_none());
        assert!(parse_decl("python", "def (): pass").is_none());
        assert!(parse_decl("python", "x = 1").is_none());
    }

    #[test]
    fn comment_keyword_matches_by_design() {
        // Contract limitation, pinned on purpose: substring scan, so a
        // keyword inside a comment still matches. Callers must not treat
        // the result as proof of a real declaration.
        assert_eq!(parse_decl("python", "# def fake(): pass").unwrap().name, "fake");
    }

    #[test]
    fn pure_and_deterministic() {
        // Contract: same input, same output, safe to re-run after failure.
        let a = parse_decl("typescript", "function spend() {}");
        let b = parse_decl("typescript", "function spend() {}");
        assert_eq!(a, b);
    }
}
