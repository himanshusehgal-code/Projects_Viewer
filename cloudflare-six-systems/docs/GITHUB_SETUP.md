# GitHub setup and push

This package is a standalone project. To avoid mixing it with an existing CRM or Teams Management repository, create a separate private repository named `cloudflare-six-systems`.

## Option 1 — GitHub CLI (recommended)

1. Install Git and GitHub CLI (`gh`) on Windows.
2. Sign in once:

```powershell
gh auth login
```

3. Open PowerShell in the extracted `cloudflare-six-systems` folder and run:

```powershell
git init
git add .
git commit -m "Initial Cloudflare six-systems suite"
git branch -M main
gh repo create cloudflare-six-systems --private --source . --remote origin --push
```

This creates a new private repo and pushes the initial commit.

## Option 2 — create the repository in GitHub first

1. Create an empty private repository named `cloudflare-six-systems` in GitHub. Do not add a README or license there.
2. From PowerShell in the extracted project folder, run:

```powershell
git init
git add .
git commit -m "Initial Cloudflare six-systems suite"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/cloudflare-six-systems.git
git push -u origin main
```

Replace `YOUR_GITHUB_USERNAME` with your account login. GitHub authentication may open in a browser.

Once pushed, connect that repository to Cloudflare Pages and follow the build settings in `CLOUDFLARE_DEPLOYMENT.md`.
