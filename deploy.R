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
