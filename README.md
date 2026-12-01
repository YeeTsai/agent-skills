# agent-skills

Claude Code 和 Codex 共用同一份 Skill 文件。两个技能可以独立安装。

| Skill | 用途 |
| --- | --- |
| [yeelabs-html-slides](yeelabs-html-slides/SKILL.md) | 制作和修改适合手机与电脑阅读的独立 HTML 幻灯片，内含起始模板。 |
| [yeelabs-slides-upload](yeelabs-slides-upload/SKILL.md) | 上传 HTML 到 YeeLabs Slides，按需要创建限时或永久分享链接。 |

## 在另一台电脑上安装

在 macOS 或 Linux 上，使用有权访问此私有仓库的 GitHub 账号克隆。以下命令会将两个技能分别链接到 Codex 和 Claude Code 的个人技能目录。已有同名安装会保留，并显示其路径。

```sh
git clone https://github.com/YeeTsai/agent-skills.git
cd agent-skills
for skill_dir in "$HOME/.agents/skills" "$HOME/.claude/skills"; do
  mkdir -p "$skill_dir"
  for skill in yeelabs-html-slides yeelabs-slides-upload; do
    target="$skill_dir/$skill"
    if [ -e "$target" ] || [ -L "$target" ]; then
      printf '已有安装：%s\n' "$target"
    else
      ln -s "$PWD/$skill" "$target"
    fi
  done
done
```

在 Codex 中输入 `$yeelabs-html-slides`，在 Claude Code 中输入 `/yeelabs-html-slides`。若列表尚未刷新，可新开会话。更新时在克隆目录运行 `git pull --ff-only`，链接的技能会随之更新。

## 上传环境

两个技能都可在任意项目中使用。模板和上传脚本均随仓库提供。上传需要 Node.js 20+ 和本站的管理员凭据。将 `SLIDES_ADMIN_SECRET_FILE` 设为本机私有密钥文件的绝对路径；已有的 `SLIDES_ADMIN_SECRET` 环境变量也可使用。密钥保存在本机，独立于本仓库。

在仓库根目录可以先查看上传命令的帮助：

```sh
node yeelabs-slides-upload/scripts/upload.mjs --help
```
