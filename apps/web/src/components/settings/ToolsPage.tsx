const LIST_PAGE_SIZE = 30;
import { DeferredPanel } from "./DeferredPanel";
import { AiPanel } from "../ai/AiPanel";
import { PlanningPanel } from "../finance/PlanningPanel";
import { Button, UnstyledButton } from "@mantine/core";
import { AccountSecurityPanel } from "../auth/AccountSecurityPanel";
const DATE_KEY_LENGTH = 10;
import type { CloudController } from "../../hooks/useCloudSync";
import { useLayoutEffect, useRef, useState } from "react";
import { restoreEntry, type Ledger } from "@hamster-ledger/core";
import type { LedgerController } from "../../hooks/useLedger";
import type { PageId, ToolDestination } from "../../app-config";
import { BooksPanel } from "./BooksPanel";
import { BackupPanel } from "./BackupPanel";
import { CategoriesPanel } from "./CategoriesPanel";
import { PreferencesPanel } from "./PreferencesPanel";
import { PrivacyPanel } from "./PrivacyPanel";
import { SyncPanel } from "./SyncPanel";
import { NetworkPanel } from "./NetworkPanel";
import { Icons } from "../Icons";
const TOOL_SECTIONS = [
  {
    id: "books",
    title: "账本管理",
    hint: "新建、切换与归档账本",
    icon: Icons.Book,
  },
  {
    id: "ai",
    title: "AI 记账与凭证",
    hint: "识别凭证，草稿确认后入账",
    icon: Icons.Sparkle,
  },
  {
    id: "planning",
    title: "生活计划与提醒",
    hint: "订阅、借贷与存钱目标",
    icon: Icons.Plan,
  },
  {
    id: "network",
    title: "家庭与联网账本",
    hint: "成员共享与联网状态",
    icon: Icons.Family,
  },
  {
    id: "sync",
    title: "云端同步",
    hint: "登录后同步个人账本",
    icon: Icons.Cloud,
  },
  {
    id: "backup",
    title: "备份与导出",
    hint: "加密备份、恢复与附件清理",
    icon: Icons.Download,
  },
  {
    id: "categories",
    title: "分类管理",
    hint: "新增、调整分类与层级",
    icon: Icons.Tag,
  },
  {
    id: "preferences",
    title: "记账偏好",
    hint: "账期、主题与金额隐藏",
    icon: Icons.Settings,
  },
  {
    id: "account",
    title: "账号安全",
    hint: "密码与登录设备",
    icon: Icons.Shield,
  },
  {
    id: "privacy",
    title: "隐私保护",
    hint: "用本机密码加密账本",
    icon: Icons.Lock,
  },
  { id: "trash", title: "回收站", hint: "恢复已删除的账单", icon: Icons.Trash },
] as const;
interface Props {
  sync: CloudController;
  controller: LedgerController;
  onNavigate: (page: PageId) => void;
  onMonth: (month: string) => void;
  destination?: ToolDestination;
}
export function ToolsPage({
  sync,
  controller,
  onNavigate,
  onMonth,
  destination,
}: Props): React.JSX.Element {
  const [error, setError] = useState("");
  const [section, setSection] = useState<string | null>(
    destination?.section ?? null,
  );
  const indexHeading = useRef<HTMLHeadingElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    setSection(destination?.section ?? null);
  }, [destination?.serial, destination?.section]);
  useLayoutEffect(() => {
    (section === null ? indexHeading.current : backButton.current)?.focus();
  }, [section]);
  const [trashLimit, setTrashLimit] = useState(LIST_PAGE_SIZE);
  const { ledger } = controller;
  async function restore(next: Ledger): Promise<void> {
    try {
      await controller.commit(next);
      setError("");
    } catch {
      setError("恢复失败，请重试。");
    }
  }
  return (
    <section className="planning-page">
      {section === null ? (
        <>
          <div className="page-heading">
            <h1 ref={indexHeading} tabIndex={-1}>
              工具与设置
            </h1>
            <p>
              {controller.network?.isConnected
                ? "家庭联网账本 · 断网时仅可查看缓存"
                : sync.isLinked
                  ? "个人同步账本 · 页面打开时尝试同步"
                  : "本机账本 · 未连接同步"}
            </p>
            {!ledger.accounts.length && (
              <Button variant="outline" onClick={() => onNavigate("assets")}>
                建立首个账户与余额基准
              </Button>
            )}
          </div>
          <div className="tools-shortcuts">
            {(
              [
                ["overview", "总览"],
                ["reports", "收支报表"],
                ["calendar", "账单日历"],
                ["budgets", "预算管理"],
                ["recurring", "周期记账"],
                ["import", "导入账单"],
                ["review", "重复核对"],
              ] as const
            ).map(([id, label]) => (
              <Button
                variant="outline"
                type="button"
                className="secondary-button"
                key={id}
                onClick={() => onNavigate(id)}
              >
                {label}
              </Button>
            ))}
          </div>
          <nav className="tools-categories" aria-label="工具分类">
            {TOOL_SECTIONS.map(({ id, title, hint, icon: Icon }) => (
              <UnstyledButton
                key={id}
                type="button"
                className="tool-card"
                aria-label={title}
                aria-describedby={`tool-hint-${id}`}
                onClick={() => setSection(id)}
              >
                <span className="tool-card-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="tool-card-copy">
                  <strong>{title}</strong>
                  <small id={`tool-hint-${id}`}>{hint}</small>
                </span>
                <Icons.Caret size={16} className="tool-card-caret" />
              </UnstyledButton>
            ))}
          </nav>
          {controller.canUndo ? (
            <Button variant="subtle" onClick={controller.undo}>
              撤销上一步
            </Button>
          ) : null}
        </>
      ) : (
        <Button
          ref={backButton}
          variant="subtle"
          className="text-button"
          onClick={() => setSection(null)}
        >
          返回工具与设置
        </Button>
      )}
      <div
        className="settings-grid"
        style={{ gridTemplateColumns: "minmax(0, 1fr)" }}
      >
        <DeferredPanel active={section === "ai"}>
          <AiPanel
            key={`ai:${controller.mode}`}
            controller={controller}
            onMonth={onMonth}
          />
        </DeferredPanel>
        <DeferredPanel active={section === "planning"}>
          <PlanningPanel key={controller.mode} controller={controller} />
        </DeferredPanel>
        <DeferredPanel active={section === "network"}>
          <NetworkPanel controller={controller} />
        </DeferredPanel>
        <DeferredPanel active={section === "books"}>
          <BooksPanel controller={controller} />
        </DeferredPanel>
        <DeferredPanel active={section === "preferences"}>
          <PreferencesPanel
            key={controller.mode}
            ledger={ledger}
            onCommit={controller.commit}
          />
        </DeferredPanel>
        <DeferredPanel active={section === "sync"}>
          {controller.network?.isConnected ? (
            <section className="panel">
              <h2>联网账本保存</h2>
              <p>
                修改通过联网操作接口保存到服务器。共享成员和连接状态见「家庭与联网账本」。
              </p>
            </section>
          ) : (
            <SyncPanel sync={sync} />
          )}
        </DeferredPanel>
        <DeferredPanel active={section === "account"}>
          <AccountSecurityPanel />
        </DeferredPanel>
        <DeferredPanel active={section === "backup"}>
          <BackupPanel key={controller.mode} controller={controller} />
        </DeferredPanel>
        <DeferredPanel active={section === "categories"}>
          <CategoriesPanel ledger={ledger} onCommit={controller.commit} />
        </DeferredPanel>
        <DeferredPanel active={section === "privacy"}>
          <PrivacyPanel />
        </DeferredPanel>
        <DeferredPanel active={section === "trash"}>
          <section className="panel">
            <h2>回收站</h2>
            <p className="muted">
              删除的账单保留在本机，可随时恢复。关联流水一起恢复。
            </p>
            {ledger.records
              .filter(
                (record) => record.isDeleted && record.status !== "duplicate",
              )
              .slice(0, trashLimit)
              .map((record) => (
                <div className="stat-row" key={record.id}>
                  <span>
                    {record.date.slice(0, DATE_KEY_LENGTH)} · {record.merchant}
                  </span>
                  <Button
                    variant="subtle"
                    type="submit"
                    className="text-button"
                    onClick={() =>
                      void restore(restoreEntry(ledger, record.id))
                    }
                  >
                    恢复
                  </Button>
                </div>
              ))}
            {ledger.records.filter(
              (record) => record.isDeleted && record.status !== "duplicate",
            ).length > trashLimit && (
              <Button
                variant="outline"
                onClick={() => setTrashLimit((count) => count + LIST_PAGE_SIZE)}
              >
                加载更多已删除账单
              </Button>
            )}
            {error ? (
              <p role="alert" className="error-message">
                {error}
              </p>
            ) : null}
          </section>
        </DeferredPanel>
      </div>
    </section>
  );
}
