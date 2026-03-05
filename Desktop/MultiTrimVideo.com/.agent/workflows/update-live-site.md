---
description: How to update the live site with improvements
---

# Update Live Site Workflow

Follow these steps to make improvements and deploy updates to your live site:

## 1. Make Your Changes Locally

Work on your improvements in your local development environment:
- Edit code files as needed
- Add new features or components
- Fix bugs or issues
- Update styling, content, or functionality

## 2. Test Locally

// turbo
```bash
npm run dev
```

- Open http://localhost:3000 in your browser
- Test all your changes thoroughly
- Verify that everything works as expected
- Check console for any errors
- Test on different browsers if needed

## 3. Build and Verify

Test that your changes build successfully for production:

// turbo
```bash
npm run build
```

This will:
- Compile your TypeScript
- Bundle your application
- Optimize for production
- Show any build errors that need fixing

If there are errors, fix them and rebuild until successful.

## 4. Commit Your Changes (Optional but Recommended)

Keep track of your changes with git:

```bash
git add .
git commit -m "Description of your changes"
```

## 5. Deploy to Production

Deploy your changes to the live site:

// turbo
```bash
npx vercel --prod
```

Or if you have Vercel CLI installed globally:

```bash
vercel --prod
```

This will:
- Upload your changes to Vercel
- Build your application on Vercel's servers
- Deploy to your production domain (multitrimvideo.com)

## 6. Verify Live Site

- Visit your live site: https://multitrimvideo.com
- Test the new features/changes
- Verify everything works in production
- Check for any console errors

## Alternative: Automatic Deployment (Recommended)

If you have connected your GitHub repository to Vercel:

1. **Push to GitHub**:
   ```bash
   git push origin main
   ```

2. **Automatic Deployment**: Vercel will automatically:
   - Detect the push
   - Build your application
   - Deploy to production (if pushing to main/master branch)
   - Or create a preview deployment (if pushing to other branches)

3. **Check Deployment**: Visit https://vercel.com/dashboard to see deployment status

## Quick Hotfix Workflow

For small urgent fixes:

1. Make the fix locally
2. Test with `npm run dev`
3. Deploy directly: `vercel --prod`
4. Verify on live site
5. Commit changes afterward: `git add . && git commit -m "Hotfix: description"`

## Tips

- **Always test locally first** before deploying
- **Use feature branches** for larger changes
- **Preview deployments**: Push to a non-main branch to get a preview URL before going live
- **Environment variables**: Update them in Vercel dashboard if needed
- **Rollback**: Use Vercel dashboard to rollback to a previous deployment if needed
