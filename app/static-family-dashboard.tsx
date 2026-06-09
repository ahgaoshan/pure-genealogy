"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Edit3,
  GitBranch,
  Plus,
  RefreshCcw,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "static-family-members-v1";

type Gender = "男" | "女" | "";

type FamilyMember = {
  id: string;
  name: string;
  gender: Gender;
  generation: number | "";
  fatherId: string | "";
  spouse: string;
  zihao: string;
  birthday: string;
  deathDate: string;
  residencePlace: string;
  officialPosition: string;
  remarks: string;
  isAlive: boolean;
  createdAt: string;
  updatedAt: string;
};

type MemberFormData = Omit<FamilyMember, "id" | "createdAt" | "updatedAt">;

type MemberNodeData = {
  member: FamilyMember;
  childCount: number;
  isMatched: boolean;
  onEdit: (id: string) => void;
};

type MemberGraphNode = Node<MemberNodeData, "familyMember">;

const now = "2026-06-09T00:00:00.000Z";

const DEMO_MEMBERS: FamilyMember[] = [
  {
    id: "m-1",
    name: "张德远",
    gender: "男",
    generation: 1,
    fatherId: "",
    spouse: "李氏",
    zihao: "怡惠",
    birthday: "1872-03-16",
    deathDate: "1941-10-08",
    residencePlace: "怡惠堂",
    officialPosition: "始迁祖",
    remarks: "迁居本地后置田兴业，族中后人尊为本支始祖。",
    isAlive: false,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "m-2",
    name: "张承礼",
    gender: "男",
    generation: 2,
    fatherId: "m-1",
    spouse: "王氏",
    zihao: "敬修",
    birthday: "1901-07-22",
    deathDate: "1978-04-19",
    residencePlace: "东院",
    officialPosition: "长房",
    remarks: "主持修订家规，重视子弟教育。",
    isAlive: false,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "m-3",
    name: "张承义",
    gender: "男",
    generation: 2,
    fatherId: "m-1",
    spouse: "赵氏",
    zihao: "守正",
    birthday: "1905-11-02",
    deathDate: "",
    residencePlace: "西院",
    officialPosition: "二房",
    remarks: "经营农事，热心族中公共事务。",
    isAlive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "m-4",
    name: "张明安",
    gender: "男",
    generation: 3,
    fatherId: "m-2",
    spouse: "陈氏",
    zihao: "慎行",
    birthday: "1930-02-14",
    deathDate: "",
    residencePlace: "南街",
    officialPosition: "教师",
    remarks: "整理旧谱手稿，留下多份世系资料。",
    isAlive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "m-5",
    name: "张明华",
    gender: "女",
    generation: 3,
    fatherId: "m-2",
    spouse: "刘志强",
    zihao: "明华",
    birthday: "1934-09-06",
    deathDate: "",
    residencePlace: "北街",
    officialPosition: "",
    remarks: "长期保存家族照片和口述资料。",
    isAlive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "m-6",
    name: "张明诚",
    gender: "男",
    generation: 3,
    fatherId: "m-3",
    spouse: "周氏",
    zihao: "笃诚",
    birthday: "1938-01-29",
    deathDate: "",
    residencePlace: "西院",
    officialPosition: "会计",
    remarks: "负责族产账册，记录详实。",
    isAlive: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "m-7",
    name: "张志文",
    gender: "男",
    generation: 4,
    fatherId: "m-4",
    spouse: "",
    zihao: "志文",
    birthday: "1962-05-20",
    deathDate: "",
    residencePlace: "城区",
    officialPosition: "工程师",
    remarks: "参与数字化族谱整理。",
    isAlive: true,
    createdAt: now,
    updatedAt: now,
  },
];

const EMPTY_FORM: MemberFormData = {
  name: "",
  gender: "",
  generation: "",
  fatherId: "",
  spouse: "",
  zihao: "",
  birthday: "",
  deathDate: "",
  residencePlace: "",
  officialPosition: "",
  remarks: "",
  isAlive: true,
};

const NODE_WIDTH = 190;
const NODE_HEIGHT = 132;

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `member-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(date: string) {
  if (!date) return "-";
  return date.replaceAll("-", ".");
}

function sortMembers(members: FamilyMember[]) {
  return [...members].sort((a, b) => {
    const genA = typeof a.generation === "number" ? a.generation : 9999;
    const genB = typeof b.generation === "number" ? b.generation : 9999;
    return genA - genB || a.name.localeCompare(b.name, "zh-CN");
  });
}

function normalizeMembers(rawMembers: FamilyMember[]) {
  return rawMembers.map((member) => ({
    ...member,
    zihao: member.zihao ?? "",
    birthday: member.birthday ?? "",
    deathDate: member.deathDate ?? "",
  }));
}

function getDescendantIds(members: FamilyMember[], rootId: string) {
  const descendants = new Set<string>();
  const queue = [rootId];

  while (queue.length > 0) {
    const parentId = queue.shift();
    const children = members.filter((member) => member.fatherId === parentId);
    children.forEach((child) => {
      if (!descendants.has(child.id)) {
        descendants.add(child.id);
        queue.push(child.id);
      }
    });
  }

  return descendants;
}

function MemberNode({ data }: NodeProps<MemberGraphNode>) {
  const { member, childCount, isMatched, onEdit } = data;

  return (
    <button
      type="button"
      onClick={() => onEdit(member.id)}
      className={cn(
        "relative w-[190px] rounded-md border bg-background px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
        isMatched && "border-emerald-600 ring-2 ring-emerald-600/20",
      )}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !bg-emerald-700" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-base font-semibold">{member.name}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {member.generation ? `第 ${member.generation} 世` : "世代未定"}
          </div>
        </div>
        <Badge variant={member.gender === "女" ? "secondary" : "outline"} className="shrink-0">
          {member.gender || "未填"}
        </Badge>
      </div>
      <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <span className="min-w-0 break-words">配偶：{member.spouse || "-"}</span>
          <span className="shrink-0">子女：{childCount}</span>
        </div>
        <div className="break-words">字号：{member.zihao || "-"}</div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !bg-emerald-700" />
    </button>
  );
}

const nodeTypes: NodeTypes = {
  familyMember: MemberNode,
};

function buildGraph(
  members: FamilyMember[],
  searchQuery: string,
  onEdit: (id: string) => void,
) {
  const memberMap = new Map(members.map((member) => [member.id, member]));
  const childrenMap = new Map<string, FamilyMember[]>();

  members.forEach((member) => {
    if (!member.fatherId) return;
    const siblings = childrenMap.get(member.fatherId) ?? [];
    siblings.push(member);
    childrenMap.set(member.fatherId, siblings);
  });

  const sorted = sortMembers(members);
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: "TB", nodesep: 48, ranksep: 92 });

  sorted.forEach((member) => {
    graph.setNode(member.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  const edges: Edge[] = [];
  sorted.forEach((member) => {
    if (!member.fatherId || !memberMap.has(member.fatherId)) return;

    graph.setEdge(member.fatherId, member.id);
    edges.push({
      id: `${member.fatherId}-${member.id}`,
      source: member.fatherId,
      target: member.id,
      type: "smoothstep",
      markerEnd: { type: MarkerType.ArrowClosed, color: "#2f6f4f" },
      style: { stroke: "#2f6f4f", strokeWidth: 1.8 },
    });
  });

  dagre.layout(graph);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const nodes: MemberGraphNode[] = sorted.map((member) => {
    const position = graph.node(member.id);
    return {
      id: member.id,
      type: "familyMember",
      position: {
        x: position.x - NODE_WIDTH / 2,
        y: position.y - NODE_HEIGHT / 2,
      },
      data: {
        member,
        childCount: childrenMap.get(member.id)?.length ?? 0,
        isMatched:
          normalizedQuery.length > 0 &&
          member.name.toLowerCase().includes(normalizedQuery),
        onEdit,
      },
    };
  });

  return { nodes, edges };
}

function FamilyGraphInner({
  members,
  searchQuery,
  onEdit,
}: {
  members: FamilyMember[];
  searchQuery: string;
  onEdit: (id: string) => void;
}) {
  const reactFlow = useReactFlow();
  const graph = useMemo(
    () => buildGraph(members, searchQuery, onEdit),
    [members, onEdit, searchQuery],
  );
  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges);

  useEffect(() => {
    setNodes(graph.nodes);
    setEdges(graph.edges);
    window.requestAnimationFrame(() => reactFlow.fitView({ padding: 0.2, duration: 250 }));
  }, [graph, reactFlow, setEdges, setNodes]);

  useEffect(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return;

    const matched = graph.nodes.find((node) =>
      node.data.member.name.toLowerCase().includes(query),
    );
    if (!matched) return;

    window.requestAnimationFrame(() => {
      reactFlow.setCenter(
        matched.position.x + NODE_WIDTH / 2,
        matched.position.y + NODE_HEIGHT / 2,
        { zoom: 1.25, duration: 350 },
      );
    });
  }, [graph.nodes, reactFlow, searchQuery]);

  if (members.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        暂无成员，新增成员后会自动生成世系树。
      </div>
    );
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      minZoom={0.15}
      maxZoom={1.8}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      nodesConnectable={false}
      proOptions={{ hideAttribution: true }}
    >
      <Background variant={BackgroundVariant.Dots} gap={18} size={1} />
      <Controls showInteractive={false} />
      <Panel position="top-right">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="bg-background/95 shadow-sm"
          onClick={() => reactFlow.fitView({ padding: 0.2, duration: 300 })}
        >
          <RotateCcw className="h-4 w-4" />
          重置视图
        </Button>
      </Panel>
    </ReactFlow>
  );
}

function FamilyGraph(props: {
  members: FamilyMember[];
  searchQuery: string;
  onEdit: (id: string) => void;
}) {
  return (
    <ReactFlowProvider>
      <FamilyGraphInner {...props} />
    </ReactFlowProvider>
  );
}

export function StaticFamilyDashboard() {
  const [members, setMembers] = useState<FamilyMember[]>(DEMO_MEMBERS);
  const [isLoaded, setIsLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<MemberFormData>(EMPTY_FORM);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      setMembers(DEMO_MEMBERS);
      setIsLoaded(true);
      return;
    }

    try {
      const parsed = JSON.parse(saved) as FamilyMember[];
      setMembers(Array.isArray(parsed) ? normalizeMembers(parsed) : DEMO_MEMBERS);
    } catch {
      setMembers(DEMO_MEMBERS);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
  }, [isLoaded, members]);

  const memberMap = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const sorted = sortMembers(members);
    if (!query) return sorted;

    return sorted.filter((member) =>
      [
        member.name,
        member.spouse,
        member.zihao,
        member.residencePlace,
        member.officialPosition,
        member.remarks,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [members, searchQuery]);

  const availableParents = useMemo(() => {
    if (!editingId) return sortMembers(members);

    const blockedIds = getDescendantIds(members, editingId);
    blockedIds.add(editingId);
    return sortMembers(members).filter((member) => !blockedIds.has(member.id));
  }, [editingId, members]);

  const stats = useMemo(() => {
    const generations = members
      .map((member) => member.generation)
      .filter((generation): generation is number => typeof generation === "number");

    return {
      total: members.length,
      alive: members.filter((member) => member.isAlive).length,
      generations: new Set(generations).size,
      roots: members.filter((member) => !member.fatherId || !memberMap.has(member.fatherId)).length,
    };
  }, [memberMap, members]);

  const openAddDialog = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setIsDialogOpen(true);
  };

  const openEditDialog = useCallback(
    (id: string) => {
      const member = memberMap.get(id);
      if (!member) return;

      setEditingId(id);
      setFormData({
        name: member.name,
        gender: member.gender,
        generation: member.generation,
        fatherId: member.fatherId,
        spouse: member.spouse,
        zihao: member.zihao,
        birthday: member.birthday,
        deathDate: member.deathDate,
        residencePlace: member.residencePlace,
        officialPosition: member.officialPosition,
        remarks: member.remarks,
        isAlive: member.isAlive,
      });
      setIsDialogOpen(true);
    },
    [memberMap],
  );

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingId(null);
    setFormData(EMPTY_FORM);
  };

  const updateForm = <K extends keyof MemberFormData>(key: K, value: MemberFormData[K]) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleFatherChange = (fatherId: string) => {
    const father = memberMap.get(fatherId);
    setFormData((current) => ({
      ...current,
      fatherId,
      generation:
        father && typeof father.generation === "number"
          ? father.generation + 1
          : current.generation,
    }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      window.alert("请填写成员姓名。");
      return;
    }

    const timestamp = new Date().toISOString();
    const payload: MemberFormData = {
      ...formData,
      name: trimmedName,
      spouse: formData.spouse.trim(),
      zihao: formData.zihao.trim(),
      birthday: formData.birthday.trim(),
      deathDate: formData.isAlive ? "" : formData.deathDate.trim(),
      residencePlace: formData.residencePlace.trim(),
      officialPosition: formData.officialPosition.trim(),
      remarks: formData.remarks.trim(),
    };

    if (editingId) {
      setMembers((current) =>
        current.map((member) =>
          member.id === editingId
            ? { ...member, ...payload, updatedAt: timestamp }
            : member,
        ),
      );
    } else {
      setMembers((current) => [
        ...current,
        {
          id: createId(),
          ...payload,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
      ]);
    }

    closeDialog();
  };

  const deleteMember = (id: string) => {
    const member = memberMap.get(id);
    if (!member) return;

    const confirmed = window.confirm(
      `确定删除“${member.name}”吗？其子成员会保留，并自动改为无父节点。`,
    );
    if (!confirmed) return;

    setMembers((current) =>
      current
        .filter((item) => item.id !== id)
        .map((item) => (item.fatherId === id ? { ...item, fatherId: "" } : item)),
    );
  };

  const resetDemoData = () => {
    const confirmed = window.confirm("确定恢复演示数据吗？当前浏览器中的族谱数据会被覆盖。");
    if (!confirmed) return;
    setMembers(DEMO_MEMBERS);
    setSearchQuery("");
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(47,111,79,0.12),transparent_34%),linear-gradient(180deg,#fbfaf6_0%,#eef4ee_100%)] text-foreground">
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-emerald-900/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-900/15 bg-white/70 px-3 py-1 text-xs text-emerald-900 shadow-sm">
              <GitBranch className="h-3.5 w-3.5" />
              本地静态版
            </div>
            <h1 className="text-3xl font-semibold tracking-normal text-stone-950 sm:text-4xl">
              张氏族谱管理系统
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
              成员资料存储在当前浏览器，支持增删改查、搜索筛选和二维世系树展示。
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[520px]">
            <StatCard label="成员" value={stats.total} />
            <StatCard label="在世" value={stats.alive} />
            <StatCard label="世代" value={stats.generations} />
            <StatCard label="根节点" value={stats.roots} />
          </div>
        </header>

        <section className="grid gap-5 xl:grid-cols-[minmax(520px,0.95fr)_minmax(640px,1.35fr)]">
          <div className="min-w-0 rounded-md border border-emerald-900/10 bg-white/85 shadow-sm backdrop-blur">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold">成员信息</h2>
                <p className="text-sm text-muted-foreground">
                  当前显示 {filteredMembers.length} / {members.length} 位成员
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="搜索姓名、居住地、职务"
                    className="w-full pl-9 sm:w-64"
                  />
                </div>
                <Button type="button" onClick={openAddDialog}>
                  <Plus className="h-4 w-4" />
                  新增成员
                </Button>
              </div>
            </div>

            <div className="max-h-[620px] overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-white">
                  <TableRow>
                    <TableHead className="min-w-28">姓名</TableHead>
                    <TableHead className="min-w-20">世代</TableHead>
                    <TableHead className="min-w-28">父亲</TableHead>
                    <TableHead className="min-w-28">居住地</TableHead>
                    <TableHead className="min-w-32 text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMembers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                        没有匹配的成员。
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => openEditDialog(member.id)}
                            className="text-left font-medium text-emerald-900 hover:underline"
                          >
                            {member.name}
                          </button>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {member.gender || "未填"} · {member.isAlive ? "在世" : "已故"}
                          </div>
                        </TableCell>
                        <TableCell>
                          {member.generation ? `第 ${member.generation} 世` : "-"}
                        </TableCell>
                        <TableCell>{memberMap.get(member.fatherId)?.name ?? "-"}</TableCell>
                        <TableCell>{member.residencePlace || "-"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              title="编辑成员"
                              onClick={() => openEditDialog(member.id)}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              title="删除成员"
                              onClick={() => deleteMember(member.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                数据键：{STORAGE_KEY}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={resetDemoData}>
                <RefreshCcw className="h-4 w-4" />
                恢复演示数据
              </Button>
            </div>
          </div>

          <div className="min-h-[640px] min-w-0 overflow-hidden rounded-md border border-emerald-900/10 bg-white/85 shadow-sm backdrop-blur">
            <div className="flex items-center justify-between border-b p-4">
              <div>
                <h2 className="text-lg font-semibold">世系树图</h2>
                <p className="text-sm text-muted-foreground">
                  点击节点可编辑成员，滚轮缩放，拖拽移动视图。
                </p>
              </div>
              <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
                <Users className="h-4 w-4" />
                {members.length} 位成员
              </div>
            </div>
            <div className="h-[calc(100vh-240px)] min-h-[560px]">
              <FamilyGraph members={members} searchQuery={searchQuery} onEdit={openEditDialog} />
            </div>
          </div>
        </section>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "编辑成员" : "新增成员"}</DialogTitle>
            <DialogDescription>
              填写成员的基本资料和父子关系，保存后表格与世系树会同步更新。
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="姓名" required>
                <Input
                  value={formData.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                  placeholder="例如：张明安"
                  required
                />
              </Field>

              <Field label="性别">
                <Select
                  value={formData.gender || "none"}
                  onValueChange={(value) => updateForm("gender", value === "none" ? "" : (value as Gender))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="选择性别" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">未填写</SelectItem>
                    <SelectItem value="男">男</SelectItem>
                    <SelectItem value="女">女</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field label="父亲">
                <Select value={formData.fatherId || "none"} onValueChange={(value) => handleFatherChange(value === "none" ? "" : value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="选择父亲" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">无父节点</SelectItem>
                    {availableParents.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                        {member.generation ? ` · 第 ${member.generation} 世` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="世代">
                <Input
                  type="number"
                  min={1}
                  value={formData.generation}
                  onChange={(event) =>
                    updateForm(
                      "generation",
                      event.target.value ? Number(event.target.value) : "",
                    )
                  }
                  placeholder="例如：4"
                />
              </Field>

              <Field label="配偶">
                <Input
                  value={formData.spouse}
                  onChange={(event) => updateForm("spouse", event.target.value)}
                  placeholder="例如：陈氏"
                />
              </Field>

              <Field label="字号">
                <Input
                  value={formData.zihao}
                  onChange={(event) => updateForm("zihao", event.target.value)}
                  placeholder="例如：怡惠、敬修"
                />
              </Field>

              <Field label="居住地">
                <Input
                  value={formData.residencePlace}
                  onChange={(event) => updateForm("residencePlace", event.target.value)}
                  placeholder="例如：怡惠堂东院"
                />
              </Field>

              <Field label="出生日期">
                <Input
                  type="text"
                  value={formData.birthday}
                  onChange={(event) => updateForm("birthday", event.target.value)}
                  placeholder="例如：1814/09/29、道光十四年、不详"
                />
              </Field>

              <Field label="职务/身份">
                <Input
                  value={formData.officialPosition}
                  onChange={(event) => updateForm("officialPosition", event.target.value)}
                  placeholder="例如：教师、长房"
                />
              </Field>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="isAlive"
                checked={formData.isAlive}
                onCheckedChange={(checked) => updateForm("isAlive", Boolean(checked))}
              />
              <Label htmlFor="isAlive">仍在世</Label>
            </div>

            {!formData.isAlive && (
              <Field label="逝世日期">
                <Input
                  type="text"
                  value={formData.deathDate}
                  onChange={(event) => updateForm("deathDate", event.target.value)}
                  placeholder="例如：1863/03/06、同治二年、不详"
                />
              </Field>
            )}

            <Field label="生平备注">
              <textarea
                value={formData.remarks}
                onChange={(event) => updateForm("remarks", event.target.value)}
                placeholder="记录迁徙、职业、家族贡献等信息"
                className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
              />
            </Field>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                取消
              </Button>
              <Button type="submit">{editingId ? "保存修改" : "添加成员"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-emerald-900/10 bg-white/80 px-4 py-3 shadow-sm">
      <div className="text-xs text-stone-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-stone-950">{value}</div>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required && <span className="ml-1 text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}
