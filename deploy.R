# deploy.R — push the Fianarana Solfa app to GitHub (then GitHub Pages serves it)
# Run from RStudio:  source("deploy.R")
#
# Uses the system git (not gert/libgit2) because libgit2 does not read the
# SSH host aliases in ~/.ssh/config (github-mada / github-aroo).

app_dir <- "/home/aroo/Documents/ZASpsafi/fianarana solfa"

# --- choose the account (SSH alias) and repository name -------------------
# github-mada -> edu-aroo account   |   github-aroo -> aroniaina92 account
remote_url <- "git@github-mada:edu-aroo/fianarana-solfa.git"
commit_msg <- paste("Update", format(Sys.time(), "%Y-%m-%d %H:%M"))

# --- bump the service-worker version so phones download the new files -----
sw <- file.path(app_dir, "sw.js")
txt <- readLines(sw, warn = FALSE)
txt <- sub("const VERSION = 'solfa-v[^']*';",
           sprintf("const VERSION = 'solfa-v%s';", format(Sys.time(), "%Y%m%d%H%M")), txt)
writeLines(txt, sw)

# --- shared songs: build hira/index.json from the .json files in hira/ ----
# Put in hira/ the songs exported from «Fanoratana solfa» (📤 Avoaka). Delete a file to remove a song.
hira_dir <- file.path(app_dir, "hira")
if (dir.exists(hira_dir)) {
  `%||%` <- function(a, b) if (is.null(a) || length(a) == 0) b else a
  files <- setdiff(list.files(hira_dir, pattern = "\\.json$", ignore.case = TRUE), "index.json")
  idx <- lapply(files, function(f) {
    s <- tryCatch(jsonlite::fromJSON(file.path(hira_dir, f), simplifyVector = FALSE),
                  error = function(e) { warning("Not a song file, skipped: ", f); NULL })
    if (is.null(s) || is.null(s$measures)) return(NULL)
    list(file = f, title = s$title %||% sub("\\..*$", "", f), author = s$author %||% "",
         key = s$key %||% "", ts = s$ts %||% "", mood = s$mood %||% "", measures = length(s$measures))
  })
  idx <- Filter(Negate(is.null), idx)
  idx <- idx[order(tolower(vapply(idx, `[[`, "", "title")))]
  jsonlite::write_json(idx, file.path(hira_dir, "index.json"), auto_unbox = TRUE, pretty = TRUE)
  message("hira/index.json: ", length(idx), " song(s)")
}

git <- function(...) {
  args <- c(...)
  message("> git ", paste(args, collapse = " "))
  out <- system2("git", c("-C", shQuote(app_dir), args), stdout = TRUE, stderr = TRUE)
  if (length(out)) message(paste(out, collapse = "\n"))
  invisible(out)
}

if (!dir.exists(file.path(app_dir, ".git"))) {
  git("init", "-b", "main")
  git("remote", "add", "origin", remote_url)
}
git("add", "-A")
git("commit", "-m", shQuote(commit_msg))
git("push", "-u", "origin", "main")

message("\nFirst time only: on GitHub open the repository -> Settings -> Pages ->",
        "\n  Source: 'Deploy from a branch', Branch: main, Folder: / (root) -> Save.",
        "\nThe app will then be at https://<account>.github.io/fianarana-solfa/")
