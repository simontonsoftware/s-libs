# Cutting a pre-release

1. `npm run git-publish -- --prerelease next`
2. Inspect `CHANGELOG.md`
3. `npm run build-libs`
4. `npm run npm-publish -- --tag next`
5. `git push --follow-tags origin master`

# Cutting a release

1. `npm run calc-micro-dash-sizes -- all`
2. `npm run docs`
3. `npm run git-publish`
4. Inspect `CHANGELOG.md`
5. `npm run build-libs`
6. `npm run npm-publish`
7. `git push --follow-tags origin master`
