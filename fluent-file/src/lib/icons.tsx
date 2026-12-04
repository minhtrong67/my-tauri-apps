import type { ComponentType, CSSProperties } from 'react';
import {
 Add24Filled, Add24Regular, AppGeneric24Filled, AppGeneric24Regular, ArrowAutofitWidth24Filled, ArrowAutofitWidth24Regular, ArrowBidirectionalLeftRight24Filled, ArrowBidirectionalLeftRight24Regular, ArrowClockwise24Filled, ArrowClockwise24Regular, ArrowDownload24Filled, ArrowDownload24Regular, ArrowLeft24Filled, ArrowLeft24Regular, ArrowReset24Filled, ArrowReset24Regular, ArrowRight24Filled, ArrowRight24Regular, ArrowSort24Filled, ArrowSort24Regular, ArrowSwap24Filled, ArrowSwap24Regular, ArrowUndo24Filled, ArrowUndo24Regular, ArrowUp24Filled, ArrowUp24Regular, Bookmark24Filled, Bookmark24Regular, BookmarkAdd24Filled, BookmarkAdd24Regular, CheckboxChecked24Filled, CheckboxChecked24Regular, Checkmark24Filled, Checkmark24Regular, CheckmarkCircle24Filled, CheckmarkCircle24Regular, ChevronDown24Filled, ChevronDown24Regular, ChevronLeft24Filled, ChevronLeft24Regular, ChevronRight24Filled, ChevronRight24Regular, ChevronUp24Filled, ChevronUp24Regular, ClipboardLink24Filled, ClipboardLink24Regular, ClipboardPaste24Filled, ClipboardPaste24Regular, Clock24Filled, Clock24Regular, Code24Filled, Code24Regular, Color24Filled, Color24Regular, Copy24Filled, Copy24Regular, Cut24Filled, Cut24Regular, Delete24Filled, Delete24Regular, Desktop24Filled, Desktop24Regular, Dismiss24Filled, Dismiss24Regular, DismissCircle24Filled, DismissCircle24Regular, Document24Filled, Document24Regular, DocumentAdd24Filled, DocumentAdd24Regular, DocumentQuestionMark24Filled, DocumentQuestionMark24Regular, DocumentSearch24Filled, DocumentSearch24Regular, DocumentTable24Filled, DocumentTable24Regular, DocumentText24Filled, DocumentText24Regular, ErrorCircle24Filled, ErrorCircle24Regular, Eye24Filled, Eye24Regular, EyeOff24Filled, EyeOff24Regular, Eyedropper24Filled, Eyedropper24Regular, Filter24Filled, Filter24Regular, Folder24Filled, Folder24Regular, FolderAdd24Filled, FolderAdd24Regular, FolderArrowRight24Filled, FolderArrowRight24Regular, FolderArrowUp24Filled, FolderArrowUp24Regular, FolderLink24Filled, FolderLink24Regular, FolderOpen24Filled, FolderOpen24Regular, FolderSearch24Filled, FolderSearch24Regular, FolderZip24Filled, FolderZip24Regular, FullScreenMaximize24Filled, FullScreenMaximize24Regular, Globe24Filled, Globe24Regular, Grid24Filled, Grid24Regular, HardDrive24Filled, HardDrive24Regular, History24Filled, History24Regular, Home24Filled, Home24Regular, Image24Filled, Image24Regular, Info24Filled, Info24Regular, Keyboard24Filled, Keyboard24Regular, LocalLanguage24Filled, LocalLanguage24Regular, MoreHorizontal24Filled, MoreHorizontal24Regular, MusicNote124Filled, MusicNote124Regular, MusicNote224Filled, MusicNote224Regular, Next24Filled, Next24Regular, Open24Filled, Open24Regular, PanelLeft24Filled, PanelLeft24Regular, PanelRight24Filled, PanelRight24Regular, PanelRightContract24Filled, PanelRightContract24Regular, Pin24Filled, Pin24Regular, PinOff24Filled, PinOff24Regular, Presenter24Filled, Presenter24Regular, Prohibited24Filled, Prohibited24Regular, QuestionCircle24Filled, QuestionCircle24Regular, ReOrder24Filled, ReOrder24Regular, ReOrderDotsHorizontal24Filled, ReOrderDotsHorizontal24Regular, Rename24Filled, Rename24Regular, Ruler24Filled, Ruler24Regular, Save24Filled, Save24Regular, Search24Filled, Search24Regular, Settings24Filled, Settings24Regular, Sparkle24Filled, Sparkle24Regular, Star24Filled, Star24Regular, Subtract24Filled, Subtract24Regular, Tag24Filled, Tag24Regular, TaskListLtr24Filled, TaskListLtr24Regular, TextBulletListLtr24Filled, TextBulletListLtr24Regular, TextColumnTwo24Filled, TextColumnTwo24Regular, TextField24Filled, TextField24Regular, TextFont24Filled, TextFont24Regular, Video24Filled, Video24Regular, Warning24Filled, Warning24Regular, WeatherMoon24Filled, WeatherMoon24Regular, WeatherSunny24Filled, WeatherSunny24Regular, Window24Filled, Window24Regular, WindowConsole20Filled, WindowConsole20Regular, Wrench24Filled, Wrench24Regular
  , Toolbox24Filled, Toolbox24Regular, ArrowShuffle24Filled, ArrowShuffle24Regular
} from '@fluentui/react-icons';
import {
 AlertCircle as LAlertCircle, AlertTriangle as LAlertTriangle, AppWindow as LAppWindow, AppWindowMac as LAppWindowMac, ArrowDownUp as LArrowDownUp, ArrowLeft as LArrowLeft, ArrowLeftRight as LArrowLeftRight, ArrowRight as LArrowRight, ArrowUp as LArrowUp, Ban as LBan, Bookmark as LBookmark, BookmarkPlus as LBookmarkPlus, Check as LCheck, CheckCircle2 as LCheckCircle2, CheckSquare as LCheckSquare, ChevronDown as LChevronDown, ChevronLeft as LChevronLeft, ChevronRight as LChevronRight, ChevronUp as LChevronUp, ClipboardCopy as LClipboardCopy, ClipboardPaste as LClipboardPaste, Clock as LClock, Code2 as LCode2, Columns2 as LColumns2, Command as LCommand, Copy as LCopy, Download as LDownload, ExternalLink as LExternalLink, Eye as LEye, EyeOff as LEyeOff, File as LFile, FileArchive as LFileArchive, FileAudio as LFileAudio, FileCode2 as LFileCode2, FileImage as LFileImage, FilePlus as LFilePlus, FileQuestion as LFileQuestion, FileSearch as LFileSearch, FileSpreadsheet as LFileSpreadsheet, FileText as LFileText, FileVideo as LFileVideo, Filter as LFilter, Folder as LFolder, FolderClosed as LFolderClosed, FolderInput as LFolderInput, FolderOpen as LFolderOpen, FolderOutput as LFolderOutput, FolderPlus as LFolderPlus, FolderSearch as LFolderSearch, FolderTree as LFolderTree, FolderUp as LFolderUp, Globe as LGlobe, HardDrive as LHardDrive, HelpCircle as LHelpCircle, History as LHistory, Home as LHome, Image as LImage, ImageIcon as LImageIcon, Info as LInfo, Keyboard as LKeyboard, Languages as LLanguages, LayoutGrid as LLayoutGrid, List as LList, ListChecks as LListChecks, Maximize as LMaximize, Maximize2 as LMaximize2, Minus as LMinus, Monitor as LMonitor, Moon as LMoon, MoreHorizontal as LMoreHorizontal, MoveHorizontal as LMoveHorizontal, Music as LMusic, Palette as LPalette, PanelLeft as LPanelLeft, PanelRight as LPanelRight, PanelRightClose as LPanelRightClose, Pencil as LPencil, Pin as LPin, PinOff as LPinOff, Pipette as LPipette, Plus as LPlus, Presentation as LPresentation, RefreshCw as LRefreshCw, Regex as LRegex, Replace as LReplace, RotateCcw as LRotateCcw, Rows3 as LRows3, Rows4 as LRows4, Ruler as LRuler, Save as LSave, Scissors as LScissors, Search as LSearch, Settings as LSettings, SkipForward as LSkipForward, Sparkles as LSparkles, SquareArrowOutUpRight as LSquareArrowOutUpRight, Star as LStar, Sun as LSun, Tag as LTag, Terminal as LTerminal, TextCursorInput as LTextCursorInput, Trash2 as LTrash2, Type as LType, Undo2 as LUndo2, Video as LVideo, Wrench as LWrench, X as LX, XCircle as LXCircle
  , Toolbox as LToolbox, Shuffle as LShuffle
} from 'lucide-react';
import { useSettings } from '../store/settings';

/** App icons. The set follows Settings > Appearance > Icon style: solid / outline (Fluent System Icons) or thin outline (Lucide).
 *  Names are lucide-style; size / className / style work as before (strokeWidth only applies to Lucide). */
interface IconProps { size?: number | string; strokeWidth?: number; className?: string; style?: CSSProperties; fill?: string; color?: string; 'aria-hidden'?: boolean; title?: string; /** always the filled glyph, whatever the icon style setting is */ solid?: boolean }
export type IconType = ComponentType<IconProps>;
export type LucideIcon = IconType;
type Raw = ComponentType<{ className?: string; style?: CSSProperties; 'aria-hidden'?: boolean }>;
type LuRaw = ComponentType<{ size?: number | string; strokeWidth?: number; className?: string; style?: CSSProperties; color?: string; 'aria-hidden'?: boolean }>;
function make(F: Raw, R: Raw, Lu: LuRaw): IconType {
  return function Icon({ size, strokeWidth, fill: _f, color, className, style, solid, ...rest }: IconProps) {
    const kind = useSettings((s) => s.iconStyle);
    if (kind === 'lucide' && !solid) return <Lu size={size ?? 24} strokeWidth={strokeWidth ?? 1.75} className={className} style={style} color={color} aria-hidden {...rest} />;
    const C = kind === 'regular' && !solid ? R : F;
    const st = size !== undefined || color ? { ...(size !== undefined ? { width: size, height: size } : null), ...(color ? { color } : null), ...style } : style;
    return <C className={className} style={st} aria-hidden {...rest} />;
  };
}

export const AlertCircle: IconType = make(ErrorCircle24Filled as Raw, ErrorCircle24Regular as Raw, LAlertCircle as LuRaw);
export const AlertTriangle: IconType = make(Warning24Filled as Raw, Warning24Regular as Raw, LAlertTriangle as LuRaw);
export const AppWindow: IconType = make(AppGeneric24Filled as Raw, AppGeneric24Regular as Raw, LAppWindow as LuRaw);
export const AppWindowMac: IconType = make(Window24Filled as Raw, Window24Regular as Raw, LAppWindowMac as LuRaw);
export const ArrowDownUp: IconType = make(ArrowSort24Filled as Raw, ArrowSort24Regular as Raw, LArrowDownUp as LuRaw);
export const ArrowLeft: IconType = make(ArrowLeft24Filled as Raw, ArrowLeft24Regular as Raw, LArrowLeft as LuRaw);
export const ArrowLeftRight: IconType = make(ArrowBidirectionalLeftRight24Filled as Raw, ArrowBidirectionalLeftRight24Regular as Raw, LArrowLeftRight as LuRaw);
export const ArrowRight: IconType = make(ArrowRight24Filled as Raw, ArrowRight24Regular as Raw, LArrowRight as LuRaw);
export const ArrowUp: IconType = make(ArrowUp24Filled as Raw, ArrowUp24Regular as Raw, LArrowUp as LuRaw);
export const Ban: IconType = make(Prohibited24Filled as Raw, Prohibited24Regular as Raw, LBan as LuRaw);
export const Bookmark: IconType = make(Bookmark24Filled as Raw, Bookmark24Regular as Raw, LBookmark as LuRaw);
export const BookmarkPlus: IconType = make(BookmarkAdd24Filled as Raw, BookmarkAdd24Regular as Raw, LBookmarkPlus as LuRaw);
export const Check: IconType = make(Checkmark24Filled as Raw, Checkmark24Regular as Raw, LCheck as LuRaw);
export const CheckCircle2: IconType = make(CheckmarkCircle24Filled as Raw, CheckmarkCircle24Regular as Raw, LCheckCircle2 as LuRaw);
export const CheckSquare: IconType = make(CheckboxChecked24Filled as Raw, CheckboxChecked24Regular as Raw, LCheckSquare as LuRaw);
export const ChevronDown: IconType = make(ChevronDown24Filled as Raw, ChevronDown24Regular as Raw, LChevronDown as LuRaw);
export const ChevronLeft: IconType = make(ChevronLeft24Filled as Raw, ChevronLeft24Regular as Raw, LChevronLeft as LuRaw);
export const ChevronRight: IconType = make(ChevronRight24Filled as Raw, ChevronRight24Regular as Raw, LChevronRight as LuRaw);
export const ChevronUp: IconType = make(ChevronUp24Filled as Raw, ChevronUp24Regular as Raw, LChevronUp as LuRaw);
export const ClipboardCopy: IconType = make(ClipboardLink24Filled as Raw, ClipboardLink24Regular as Raw, LClipboardCopy as LuRaw);
export const ClipboardPaste: IconType = make(ClipboardPaste24Filled as Raw, ClipboardPaste24Regular as Raw, LClipboardPaste as LuRaw);
export const Clock: IconType = make(Clock24Filled as Raw, Clock24Regular as Raw, LClock as LuRaw);
export const Code2: IconType = make(Code24Filled as Raw, Code24Regular as Raw, LCode2 as LuRaw);
export const Columns2: IconType = make(TextColumnTwo24Filled as Raw, TextColumnTwo24Regular as Raw, LColumns2 as LuRaw);
export const Command: IconType = make(Search24Filled as Raw, Search24Regular as Raw, LCommand as LuRaw);
export const Copy: IconType = make(Copy24Filled as Raw, Copy24Regular as Raw, LCopy as LuRaw);
export const Download: IconType = make(ArrowDownload24Filled as Raw, ArrowDownload24Regular as Raw, LDownload as LuRaw);
export const ExternalLink: IconType = make(Open24Filled as Raw, Open24Regular as Raw, LExternalLink as LuRaw);
export const Eye: IconType = make(Eye24Filled as Raw, Eye24Regular as Raw, LEye as LuRaw);
export const EyeOff: IconType = make(EyeOff24Filled as Raw, EyeOff24Regular as Raw, LEyeOff as LuRaw);
export const File: IconType = make(Document24Filled as Raw, Document24Regular as Raw, LFile as LuRaw);
export const FileArchive: IconType = make(FolderZip24Filled as Raw, FolderZip24Regular as Raw, LFileArchive as LuRaw);
export const FileAudio: IconType = make(MusicNote224Filled as Raw, MusicNote224Regular as Raw, LFileAudio as LuRaw);
export const FileCode2: IconType = make(Code24Filled as Raw, Code24Regular as Raw, LFileCode2 as LuRaw);
export const FileImage: IconType = make(Image24Filled as Raw, Image24Regular as Raw, LFileImage as LuRaw);
export const FilePlus: IconType = make(DocumentAdd24Filled as Raw, DocumentAdd24Regular as Raw, LFilePlus as LuRaw);
export const FileQuestion: IconType = make(DocumentQuestionMark24Filled as Raw, DocumentQuestionMark24Regular as Raw, LFileQuestion as LuRaw);
export const FileSearch: IconType = make(DocumentSearch24Filled as Raw, DocumentSearch24Regular as Raw, LFileSearch as LuRaw);
export const FileSpreadsheet: IconType = make(DocumentTable24Filled as Raw, DocumentTable24Regular as Raw, LFileSpreadsheet as LuRaw);
export const FileText: IconType = make(DocumentText24Filled as Raw, DocumentText24Regular as Raw, LFileText as LuRaw);
export const FileVideo: IconType = make(Video24Filled as Raw, Video24Regular as Raw, LFileVideo as LuRaw);
export const Filter: IconType = make(Filter24Filled as Raw, Filter24Regular as Raw, LFilter as LuRaw);
export const Folder: IconType = make(Folder24Filled as Raw, Folder24Regular as Raw, LFolder as LuRaw);
export const FolderClosed: IconType = make(Folder24Filled as Raw, Folder24Regular as Raw, LFolderClosed as LuRaw);
export const FolderInput: IconType = make(FolderArrowRight24Filled as Raw, FolderArrowRight24Regular as Raw, LFolderInput as LuRaw);
export const FolderOpen: IconType = make(FolderOpen24Filled as Raw, FolderOpen24Regular as Raw, LFolderOpen as LuRaw);
export const FolderOutput: IconType = make(FolderArrowUp24Filled as Raw, FolderArrowUp24Regular as Raw, LFolderOutput as LuRaw);
export const FolderPlus: IconType = make(FolderAdd24Filled as Raw, FolderAdd24Regular as Raw, LFolderPlus as LuRaw);
export const FolderSearch: IconType = make(FolderSearch24Filled as Raw, FolderSearch24Regular as Raw, LFolderSearch as LuRaw);
export const FolderTree: IconType = make(FolderLink24Filled as Raw, FolderLink24Regular as Raw, LFolderTree as LuRaw);
export const FolderUp: IconType = make(FolderArrowUp24Filled as Raw, FolderArrowUp24Regular as Raw, LFolderUp as LuRaw);
export const Globe: IconType = make(Globe24Filled as Raw, Globe24Regular as Raw, LGlobe as LuRaw);
export const HardDrive: IconType = make(HardDrive24Filled as Raw, HardDrive24Regular as Raw, LHardDrive as LuRaw);
export const HelpCircle: IconType = make(QuestionCircle24Filled as Raw, QuestionCircle24Regular as Raw, LHelpCircle as LuRaw);
export const History: IconType = make(History24Filled as Raw, History24Regular as Raw, LHistory as LuRaw);
export const Home: IconType = make(Home24Filled as Raw, Home24Regular as Raw, LHome as LuRaw);
export const Image: IconType = make(Image24Filled as Raw, Image24Regular as Raw, LImage as LuRaw);
export const ImageIcon: IconType = make(Image24Filled as Raw, Image24Regular as Raw, LImageIcon as LuRaw);
export const Info: IconType = make(Info24Filled as Raw, Info24Regular as Raw, LInfo as LuRaw);
export const Keyboard: IconType = make(Keyboard24Filled as Raw, Keyboard24Regular as Raw, LKeyboard as LuRaw);
export const Languages: IconType = make(LocalLanguage24Filled as Raw, LocalLanguage24Regular as Raw, LLanguages as LuRaw);
export const LayoutGrid: IconType = make(Grid24Filled as Raw, Grid24Regular as Raw, LLayoutGrid as LuRaw);
export const List: IconType = make(TextBulletListLtr24Filled as Raw, TextBulletListLtr24Regular as Raw, LList as LuRaw);
export const ListChecks: IconType = make(TaskListLtr24Filled as Raw, TaskListLtr24Regular as Raw, LListChecks as LuRaw);
export const Maximize: IconType = make(FullScreenMaximize24Filled as Raw, FullScreenMaximize24Regular as Raw, LMaximize as LuRaw);
export const Maximize2: IconType = make(FullScreenMaximize24Filled as Raw, FullScreenMaximize24Regular as Raw, LMaximize2 as LuRaw);
export const Minus: IconType = make(Subtract24Filled as Raw, Subtract24Regular as Raw, LMinus as LuRaw);
export const Monitor: IconType = make(Desktop24Filled as Raw, Desktop24Regular as Raw, LMonitor as LuRaw);
export const Moon: IconType = make(WeatherMoon24Filled as Raw, WeatherMoon24Regular as Raw, LMoon as LuRaw);
export const MoreHorizontal: IconType = make(MoreHorizontal24Filled as Raw, MoreHorizontal24Regular as Raw, LMoreHorizontal as LuRaw);
export const MoveHorizontal: IconType = make(ArrowAutofitWidth24Filled as Raw, ArrowAutofitWidth24Regular as Raw, LMoveHorizontal as LuRaw);
export const Music: IconType = make(MusicNote124Filled as Raw, MusicNote124Regular as Raw, LMusic as LuRaw);
export const Palette: IconType = make(Color24Filled as Raw, Color24Regular as Raw, LPalette as LuRaw);
export const PanelLeft: IconType = make(PanelLeft24Filled as Raw, PanelLeft24Regular as Raw, LPanelLeft as LuRaw);
export const PanelRight: IconType = make(PanelRight24Filled as Raw, PanelRight24Regular as Raw, LPanelRight as LuRaw);
export const PanelRightClose: IconType = make(PanelRightContract24Filled as Raw, PanelRightContract24Regular as Raw, LPanelRightClose as LuRaw);
export const Pencil: IconType = make(Rename24Filled as Raw, Rename24Regular as Raw, LPencil as LuRaw);
export const Pin: IconType = make(Pin24Filled as Raw, Pin24Regular as Raw, LPin as LuRaw);
export const PinOff: IconType = make(PinOff24Filled as Raw, PinOff24Regular as Raw, LPinOff as LuRaw);
export const Pipette: IconType = make(Eyedropper24Filled as Raw, Eyedropper24Regular as Raw, LPipette as LuRaw);
export const Plus: IconType = make(Add24Filled as Raw, Add24Regular as Raw, LPlus as LuRaw);
export const Presentation: IconType = make(Presenter24Filled as Raw, Presenter24Regular as Raw, LPresentation as LuRaw);
export const RefreshCw: IconType = make(ArrowClockwise24Filled as Raw, ArrowClockwise24Regular as Raw, LRefreshCw as LuRaw);
export const Regex: IconType = make(Code24Filled as Raw, Code24Regular as Raw, LRegex as LuRaw);
export const Replace: IconType = make(ArrowSwap24Filled as Raw, ArrowSwap24Regular as Raw, LReplace as LuRaw);
export const RotateCcw: IconType = make(ArrowReset24Filled as Raw, ArrowReset24Regular as Raw, LRotateCcw as LuRaw);
export const Rows3: IconType = make(ReOrder24Filled as Raw, ReOrder24Regular as Raw, LRows3 as LuRaw);
export const Rows4: IconType = make(ReOrderDotsHorizontal24Filled as Raw, ReOrderDotsHorizontal24Regular as Raw, LRows4 as LuRaw);
export const Ruler: IconType = make(Ruler24Filled as Raw, Ruler24Regular as Raw, LRuler as LuRaw);
export const Save: IconType = make(Save24Filled as Raw, Save24Regular as Raw, LSave as LuRaw);
export const Scissors: IconType = make(Cut24Filled as Raw, Cut24Regular as Raw, LScissors as LuRaw);
export const Search: IconType = make(Search24Filled as Raw, Search24Regular as Raw, LSearch as LuRaw);
export const Settings: IconType = make(Settings24Filled as Raw, Settings24Regular as Raw, LSettings as LuRaw);
export const SkipForward: IconType = make(Next24Filled as Raw, Next24Regular as Raw, LSkipForward as LuRaw);
export const Sparkles: IconType = make(Sparkle24Filled as Raw, Sparkle24Regular as Raw, LSparkles as LuRaw);
export const SquareArrowOutUpRight: IconType = make(Open24Filled as Raw, Open24Regular as Raw, LSquareArrowOutUpRight as LuRaw);
export const Star: IconType = make(Star24Filled as Raw, Star24Regular as Raw, LStar as LuRaw);
export const Sun: IconType = make(WeatherSunny24Filled as Raw, WeatherSunny24Regular as Raw, LSun as LuRaw);
export const Tag: IconType = make(Tag24Filled as Raw, Tag24Regular as Raw, LTag as LuRaw);
export const Terminal: IconType = make(WindowConsole20Filled as Raw, WindowConsole20Regular as Raw, LTerminal as LuRaw);
export const TextCursorInput: IconType = make(TextField24Filled as Raw, TextField24Regular as Raw, LTextCursorInput as LuRaw);
export const Trash2: IconType = make(Delete24Filled as Raw, Delete24Regular as Raw, LTrash2 as LuRaw);
export const Type: IconType = make(TextFont24Filled as Raw, TextFont24Regular as Raw, LType as LuRaw);
export const Undo2: IconType = make(ArrowUndo24Filled as Raw, ArrowUndo24Regular as Raw, LUndo2 as LuRaw);
export const Video: IconType = make(Video24Filled as Raw, Video24Regular as Raw, LVideo as LuRaw);
export const Wrench: IconType = make(Wrench24Filled as Raw, Wrench24Regular as Raw, LWrench as LuRaw);
export const X: IconType = make(Dismiss24Filled as Raw, Dismiss24Regular as Raw, LX as LuRaw);
export const XCircle: IconType = make(DismissCircle24Filled as Raw, DismissCircle24Regular as Raw, LXCircle as LuRaw);
export const Toolbox: IconType = make(Toolbox24Filled as Raw, Toolbox24Regular as Raw, LToolbox as LuRaw);
export const Shuffle: IconType = make(ArrowShuffle24Filled as Raw, ArrowShuffle24Regular as Raw, LShuffle as LuRaw);
