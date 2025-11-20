declare module 'pdf2json' {
    export default class PDFParser {
        constructor(context?: any, shouldParseDocumentation?: number);
        on(event: string, callback: (data: any) => void): void;
        parseBuffer(buffer: Buffer): void;
        getRawTextContent(): string;
    }
}
